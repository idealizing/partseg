"""
API 路由
合并所有路由到单文件
"""
import os
import uuid
from pathlib import Path
from typing import List, Optional, Dict, Any
from fastapi import APIRouter, UploadFile, File, HTTPException, Form
from fastapi.responses import FileResponse, JSONResponse
from PIL import Image

from ..core.config import settings
from ..core.logging import logger
from ..services.segmentation import get_segmentation_service
from ..services.task_queue import get_task_queue, TaskStatus
from .schemas import (
    UploadResponse,
    SegmentRequest,
    SegmentResponse,
    TaskStatusResponse,
    HealthResponse,
)


router = APIRouter()

# ==================== 全局状态 ====================

_segment_logs: List[Dict] = []
_api_config: Dict[str, Any] = {
    "provider": "glm",
    "api_key": settings.VLM_API_KEY,
    "base_url": settings.VLM_BASE_URL,
    "model": settings.VLM_MODEL,
    "image_model": settings.IMAGE_GEN_MODEL,
    "has_key": bool(settings.VLM_API_KEY)
}


# ==================== 通用接口 ====================

@router.post("/upload", response_model=UploadResponse)
async def upload_image(file: UploadFile = File(...)):
    """上传图像"""
    try:
        file_id = str(uuid.uuid4())
        ext = Path(file.filename).suffix or ".jpg"
        save_path = settings.UPLOAD_DIR / f"{file_id}{ext}"

        content = await file.read()
        with open(save_path, "wb") as f:
            f.write(content)

        image = Image.open(save_path)

        return UploadResponse(
            file_id=file_id,
            filename=file.filename,
            width=image.size[0],
            height=image.size[1],
            size=len(content)
        )
    except Exception as e:
        logger.error(f"Upload failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/health", response_model=HealthResponse)
async def health_check():
    """健康检查"""
    service = get_segmentation_service()
    return HealthResponse(
        status="healthy" if service.models_loaded else "not_ready",
        models_loaded=service.models_loaded,
        device=settings.DEVICE,
        version="2.0.0"
    )


@router.get("/config")
async def get_config():
    """获取配置"""
    return {
        "model": settings.VLM_MODEL,
        "device": settings.DEVICE,
        "max_depth": settings.MAX_DEPTH,
        "score_threshold": settings.SAM_SCORE_THRESHOLD
    }


@router.post("/models/load")
async def load_models(vlm_api_key: str = None):
    """加载模型"""
    try:
        service = get_segmentation_service()
        service.load_models(vlm_api_key=vlm_api_key)
        return {"status": "loaded", "models_loaded": service.models_loaded}
    except Exception as e:
        logger.error(f"Failed to load models: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== 主体分割 ====================

@router.post("/segment")
async def start_segmentation(
    file_id: str = Form(None),
    image_path: str = Form(None),
    vlm_api_key: str = Form(None)
):
    """开始主体分割"""
    global _segment_logs
    _segment_logs = []  # 重置日志

    try:
        actual_path = _resolve_image_path(file_id, image_path)
        service = get_segmentation_service()

        task_id = service.segment_subject_async(actual_path)

        return SegmentResponse(
            task_id=task_id,
            status="started",
            message="Segmentation started"
        )
    except Exception as e:
        logger.error(f"Failed to start segmentation: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/segment/logs")
async def get_segment_logs():
    """获取分割日志"""
    service = get_segmentation_service()

    if hasattr(service, '_deconstructor') and service._deconstructor:
        logs = service._deconstructor.get_steps()
        return {"logs": logs, "count": len(logs)}

    return {"logs": _segment_logs, "count": len(_segment_logs)}


# ==================== 全粒度分割 ====================

@router.post("/full-granularity/start")
async def start_full_granularity(
    file: UploadFile = File(None),
    file_id: str = Form(None),
    image_path: str = Form(None),
    max_depth: int = Form(2),
    vlm_api_key: str = Form(None)
):
    """开始全粒度分割"""
    try:
        # 处理上传文件
        if file and file.filename:
            fid = str(uuid.uuid4())
            ext = Path(file.filename).suffix or ".jpg"
            save_path = settings.UPLOAD_DIR / f"{fid}{ext}"
            content = await file.read()
            with open(save_path, "wb") as f:
                f.write(content)
            actual_path = str(save_path)
        else:
            actual_path = _resolve_image_path(file_id, image_path)

        service = get_segmentation_service()
        task_id = service.segment_full_granularity_async(actual_path, max_depth)

        return SegmentResponse(
            task_id=task_id,
            status="started",
            message="Full granularity segmentation started"
        )
    except Exception as e:
        logger.error(f"Failed to start segmentation: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/full-granularity/tasks/{task_id}")
async def get_full_granularity_status(task_id: str):
    """获取全粒度分割任务状态"""
    return await _get_task_status(task_id)


@router.get("/full-granularity/tasks/{task_id}/result")
async def get_full_granularity_result(task_id: str):
    """获取全粒度分割任务结果"""
    return await _get_task_result(task_id)


@router.get("/full-granularity/logs")
async def get_full_granularity_logs():
    """获取全粒度分割日志"""
    service = get_segmentation_service()

    if hasattr(service, '_full_deconstructor') and service._full_deconstructor:
        logs = service._full_deconstructor.get_steps()
        return {"logs": logs, "count": len(logs)}

    return {"logs": [], "count": 0}


# ==================== SAM3 直接使用 ====================

@router.post("/sam3-test/upload")
async def sam3_test_upload(file: UploadFile = File(...)):
    """SAM3 测试上传"""
    return await upload_image(file)


@router.post("/sam3-test/segment")
async def sam3_test_segment(
    file_id: str = Form(...),
    prompts: str = Form(...),
    score_threshold: float = Form(0.3)
):
    """SAM3 测试分割"""
    try:
        files = list(settings.UPLOAD_DIR.glob(f"{file_id}.*"))
        if not files:
            raise HTTPException(status_code=404, detail=f"File not found: {file_id}")

        actual_path = str(files[0])
        prompt_list = [p.strip() for p in prompts.split(",") if p.strip()]

        if not prompt_list:
            raise HTTPException(status_code=400, detail="No prompts provided")

        service = get_segmentation_service()
        result = service.segment_with_prompts(actual_path, prompt_list, score_threshold)

        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"SAM3 test failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/sam3-test/segment-direct")
async def sam3_test_segment_direct(
    file: UploadFile = File(...),
    prompts: str = Form(...),
    score_threshold: float = Form(0.3)
):
    """SAM3 直接分割"""
    try:
        # 保存上传文件
        file_id = str(uuid.uuid4())
        ext = Path(file.filename).suffix or ".jpg"
        save_path = settings.UPLOAD_DIR / f"{file_id}{ext}"
        content = await file.read()
        with open(save_path, "wb") as f:
            f.write(content)

        prompt_list = [p.strip() for p in prompts.split(",") if p.strip()]

        if not prompt_list:
            raise HTTPException(status_code=400, detail="No prompts provided")

        service = get_segmentation_service()
        result = service.segment_with_prompts(str(save_path), prompt_list, score_threshold)

        return result
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"SAM3 direct test failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== 任务管理 ====================

@router.get("/tasks/{task_id}", response_model=TaskStatusResponse)
async def get_task_status(task_id: str):
    """获取任务状态"""
    return await _get_task_status(task_id)


@router.get("/tasks/{task_id}/result")
async def get_task_result(task_id: str):
    """获取任务结果"""
    return await _get_task_result(task_id)


@router.delete("/tasks/{task_id}")
async def cancel_task(task_id: str):
    """取消任务"""
    queue = get_task_queue()
    task = queue.get_task(task_id)

    if task is None:
        raise HTTPException(status_code=404, detail=f"Task not found: {task_id}")

    # 标记为失败
    queue._update_task(
        task_id,
        TaskStatus.FAILED,
        task.progress,
        "Cancelled by user"
    )

    return {"status": "cancelled", "task_id": task_id}


# ==================== 结果获取 ====================

@router.get("/results/{result_id}/image")
async def get_result_image(result_id: str):
    """获取结果图像"""
    patterns = [
        f"result_{result_id}.*",
        f"full_granularity_{result_id}.*",
        f"sam3_direct_{result_id}.*"
    ]

    for pattern in patterns:
        files = list(settings.OUTPUT_DIR.glob(pattern))
        if files:
            return FileResponse(
                files[0],
                media_type="image/png",
                filename=f"{result_id}.png"
            )

    raise HTTPException(status_code=404, detail=f"Result not found: {result_id}")


@router.get("/output/{filename}")
async def get_output_file(filename: str):
    """获取输出文件"""
    file_path = settings.OUTPUT_DIR / filename
    if file_path.exists():
        return FileResponse(file_path)
    raise HTTPException(status_code=404, detail=f"File not found: {filename}")


# ==================== API 配置 ====================

@router.get("/api-config/providers")
async def get_api_providers():
    """获取 API 提供商列表"""
    return {
        "providers": [
            {"id": "glm", "name": "GLM (智谱)", "models": ["GLM-4V-Flash", "GLM-4V"], "image_models": ["GLM-CogView3-Flash"]},
            {"id": "openai", "name": "OpenAI", "models": ["gpt-4-vision-preview", "gpt-4o"], "image_models": ["dall-e-3"]},
            {"id": "qwen", "name": "Qwen (通义千问)", "models": ["qwen-vl-max", "qwen-vl-plus"], "image_models": []},
        ]
    }


@router.get("/api-config/current")
async def get_api_config():
    """获取当前 API 配置"""
    return _api_config


@router.post("/api-config/save")
async def save_api_config(config: Dict[str, Any]):
    """保存 API 配置"""
    global _api_config

    _api_config.update({
        "provider": config.get("provider", "glm"),
        "api_key": config.get("api_key", ""),
        "base_url": config.get("base_url", settings.VLM_BASE_URL),
        "model": config.get("model", settings.VLM_MODEL),
        "image_model": config.get("image_model", settings.IMAGE_GEN_MODEL),
        "has_key": bool(config.get("api_key"))
    })

    # 如果提供了新的 API key，更新设置
    if config.get("api_key"):
        settings.VLM_API_KEY = config["api_key"]

    return _api_config


@router.post("/api-config/clear")
async def clear_api_config():
    """清除 API 配置"""
    global _api_config

    _api_config = {
        "provider": "glm",
        "api_key": "",
        "base_url": settings.VLM_BASE_URL,
        "model": settings.VLM_MODEL,
        "image_model": settings.IMAGE_GEN_MODEL,
        "has_key": False
    }

    return _api_config


@router.get("/api-config/test")
async def test_api_connection():
    """测试 API 连接"""
    if not _api_config.get("api_key"):
        return {"success": False, "error": "No API key configured"}

    try:
        # 简单测试：尝试创建 VLM 实例
        from ..models.vlm import VLMPlanner
        vlm = VLMPlanner(
            api_key=_api_config["api_key"],
            model=_api_config["model"],
            base_url=_api_config["base_url"]
        )

        if vlm.is_loaded:
            return {"success": True, "message": "API key valid"}
        else:
            return {"success": False, "error": "API key validation failed"}
    except Exception as e:
        return {"success": False, "error": str(e)}


# ==================== 图像生成 ====================

@router.post("/image/generate")
async def generate_image(
    prompt: str = Form(...),
    size: str = Form("1024x1024"),
    api_key: str = Form(None)
):
    """生成图像"""
    # 简化实现：返回提示
    return {
        "success": False,
        "error": "Image generation requires external API",
        "hint": f"Prompt: {prompt}, Size: {size}"
    }


@router.get("/image/models")
async def get_image_models():
    """获取图像生成模型列表"""
    return {
        "models": [
            {"id": "GLM-CogView3-Flash", "name": "GLM CogView3 Flash"},
            {"id": "dall-e-3", "name": "DALL-E 3"},
        ]
    }


# ==================== 数据集生成 ====================

@router.get("/dataset/templates")
async def get_dataset_templates():
    """获取数据集模板"""
    return {
        "templates": [
            {"id": "plane", "name": "飞机部件", "parts": ["wing", "engine", "tail", "wheel", "fuselage"]},
            {"id": "car", "name": "汽车部件", "parts": ["wheel", "window", "door", "light", "bumper"]},
            {"id": "person", "name": "人体部件", "parts": ["head", "torso", "arm", "leg", "hand"]},
        ]
    }


@router.post("/dataset/single-test")
async def dataset_single_test(
    file: UploadFile = File(...),
    prompts: str = Form(""),
    use_vlm: bool = Form(True),
    category: str = Form(""),
    score_threshold: float = Form(0.3),
    min_area: float = Form(0.01)
):
    """数据集单张测试"""
    try:
        # 保存文件
        file_id = str(uuid.uuid4())
        ext = Path(file.filename).suffix or ".jpg"
        save_path = settings.UPLOAD_DIR / f"{file_id}{ext}"
        content = await file.read()
        with open(save_path, "wb") as f:
            f.write(content)

        service = get_segmentation_service()

        if use_vlm:
            # 使用 VLM 自动分割
            result = service.segment_subject(str(save_path))
        else:
            # 使用指定 prompts
            prompt_list = [p.strip() for p in prompts.split(",") if p.strip()]
            if not prompt_list:
                prompt_list = ["object"]
            result = service.segment_with_prompts(str(save_path), prompt_list, score_threshold)

        return {
            "success": True,
            "result": result,
            "file_id": file_id
        }
    except Exception as e:
        logger.error(f"Dataset test failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/dataset/batch/create")
async def create_dataset_batch(config: Dict[str, Any]):
    """创建批量数据集任务"""
    return {
        "task_id": str(uuid.uuid4()),
        "status": "created",
        "config": config
    }


@router.get("/dataset/batch/{task_id}/status")
async def get_dataset_batch_status(task_id: str):
    """获取批量任务状态"""
    return {
        "task_id": task_id,
        "status": "pending",
        "progress": 0
    }


@router.post("/dataset/batch/{task_id}/pause")
async def pause_dataset_batch(task_id: str):
    """暂停批量任务"""
    return {"status": "paused", "task_id": task_id}


@router.post("/dataset/batch/{task_id}/resume")
async def resume_dataset_batch(task_id: str):
    """恢复批量任务"""
    return {"status": "running", "task_id": task_id}


@router.post("/dataset/batch/{task_id}/stop")
async def stop_dataset_batch(task_id: str):
    """停止批量任务"""
    return {"status": "stopped", "task_id": task_id}


@router.post("/dataset/scan-folder")
async def scan_folder(folder_path: str = Form(...)):
    """扫描文件夹"""
    path = Path(folder_path)
    if not path.exists():
        raise HTTPException(status_code=404, detail=f"Folder not found: {folder_path}")

    images = list(path.glob("*.jpg")) + list(path.glob("*.png")) + list(path.glob("*.jpeg"))

    return {
        "folder": folder_path,
        "image_count": len(images),
        "images": [str(f) for f in images[:100]]  # 最多返回100个
    }


@router.get("/dataset/browse-folders")
async def browse_folders(base_path: str = ""):
    """浏览文件夹"""
    if base_path:
        path = Path(base_path)
    else:
        path = Path("/")

    if not path.exists():
        raise HTTPException(status_code=404, detail=f"Path not found: {base_path}")

    folders = [str(f) for f in path.iterdir() if f.is_dir()][:50]

    return {
        "current": str(path),
        "folders": folders
    }


# ==================== VLM 接口 ====================

@router.post("/vlm/detect")
async def vlm_detect_object(
    file: UploadFile = File(None),
    file_id: str = Form(None)
):
    """VLM 检测物体"""
    try:
        actual_path = await _resolve_upload_path(file, file_id)
        image = Image.open(actual_path).convert("RGB")

        from ..models.vlm import VLMPlanner
        vlm = VLMPlanner(
            api_key=_api_config.get("api_key"),
            model=_api_config.get("model"),
            base_url=_api_config.get("base_url")
        )
        result = vlm.detect_main_object(image)

        return {"object": result}
    except Exception as e:
        logger.error(f"VLM detect failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/vlm/parts")
async def vlm_suggest_parts(
    file: UploadFile = File(None),
    file_id: str = Form(None),
    parent_name: str = Form(...)
):
    """VLM 建议部件"""
    try:
        actual_path = await _resolve_upload_path(file, file_id)
        image = Image.open(actual_path).convert("RGB")

        from ..models.vlm import VLMPlanner
        vlm = VLMPlanner(
            api_key=_api_config.get("api_key"),
            model=_api_config.get("model"),
            base_url=_api_config.get("base_url")
        )
        parts = vlm.suggest_parts(image, parent_name)

        return {"parts": parts, "parent": parent_name}
    except Exception as e:
        logger.error(f"VLM suggest failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


# ==================== 辅助函数 ====================

def _resolve_image_path(file_id: Optional[str], image_path: Optional[str]) -> str:
    """解析图像路径"""
    if file_id:
        files = list(settings.UPLOAD_DIR.glob(f"{file_id}.*"))
        if not files:
            raise HTTPException(status_code=404, detail=f"File not found: {file_id}")
        return str(files[0])
    elif image_path:
        if not os.path.exists(image_path):
            raise HTTPException(status_code=404, detail=f"Image not found: {image_path}")
        return image_path
    else:
        raise HTTPException(status_code=400, detail="Either file_id or image_path is required")


async def _resolve_upload_path(file: Optional[UploadFile], file_id: Optional[str]) -> str:
    """解析上传文件路径"""
    if file and file.filename:
        fid = str(uuid.uuid4())
        ext = Path(file.filename).suffix or ".jpg"
        save_path = settings.UPLOAD_DIR / f"{fid}{ext}"
        content = await file.read()
        with open(save_path, "wb") as f:
            f.write(content)
        return str(save_path)
    elif file_id:
        files = list(settings.UPLOAD_DIR.glob(f"{file_id}.*"))
        if not files:
            raise HTTPException(status_code=404, detail=f"File not found: {file_id}")
        return str(files[0])
    else:
        raise HTTPException(status_code=400, detail="Either file or file_id is required")


async def _get_task_status(task_id: str) -> Dict:
    """获取任务状态"""
    queue = get_task_queue()
    task = queue.get_task(task_id)

    if task is None:
        raise HTTPException(status_code=404, detail=f"Task not found: {task_id}")

    return {
        "task_id": task_id,
        "status": task.status.value,
        "progress": task.progress,
        "message": task.message,
        "created_at": task.created_at,
        "completed_at": task.completed_at
    }


async def _get_task_result(task_id: str) -> Dict:
    """获取任务结果"""
    queue = get_task_queue()
    task = queue.get_task(task_id)

    if task is None:
        raise HTTPException(status_code=404, detail=f"Task not found: {task_id}")

    if task.result is None:
        if task.status == TaskStatus.PROCESSING:
            return JSONResponse(
                status_code=202,
                content={"status": "processing", "message": "Task still running"}
            )
        raise HTTPException(status_code=400, detail=f"Task failed: {task.message}")

    return task.result
