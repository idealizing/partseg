"""分割服务模块"""
import time
from typing import Dict, Any, Optional, List
from pathlib import Path
from PIL import Image
import numpy as np

from ..core.config import settings
from ..core.logging import logger
from ..models.vlm import VLMPlanner
from ..models.sam3 import SAM3Segmenter
from ..models.deconstructor import RecursiveDeconstructor, FullGranularityDeconstructor
from ..utils.image import save_result_visualization
from ..utils.mask import mask_to_rle
from .task_queue import get_task_queue


class SegmentationService:
    """分割服务"""

    def __init__(self):
        self._vlm: Optional[VLMPlanner] = None
        self._sam: Optional[SAM3Segmenter] = None
        self._deconstructor: Optional[RecursiveDeconstructor] = None
        self._full_deconstructor: Optional[FullGranularityDeconstructor] = None
        self._models_loaded = False

        logger.info("[SegmentationService] Initialized")

    def load_models(self, force: bool = False, vlm_api_key: Optional[str] = None) -> None:
        """加载模型"""
        if self._models_loaded and not force:
            return

        logger.info("[SegmentationService] Loading models...")

        try:
            # VLM
            api_key = vlm_api_key or settings.VLM_API_KEY
            self._vlm = VLMPlanner(api_key=api_key)

            # SAM3
            self._sam = SAM3Segmenter()
            self._sam.load_model()

            # Deconstructor
            self._deconstructor = RecursiveDeconstructor(
                vlm=self._vlm,
                sam=self._sam,
                max_depth=settings.MAX_DEPTH
            )

            self._full_deconstructor = FullGranularityDeconstructor(
                vlm=self._vlm,
                sam=self._sam,
                max_depth=settings.MAX_DEPTH
            )

            self._models_loaded = True
            logger.info("[SegmentationService] Models loaded")

        except Exception as e:
            logger.error(f"[SegmentationService] Failed to load models: {e}")
            raise

    @property
    def models_loaded(self) -> bool:
        return self._models_loaded

    # ==================== 主体分割 ====================

    def segment_subject(
        self,
        image_path: str,
        task_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        主体分割

        Args:
            image_path: 图像路径
            task_id: 任务ID

        Returns:
            分割结果
        """
        start_time = time.time()

        if not self._models_loaded:
            self.load_models()

        if task_id:
            queue = get_task_queue()
            queue.update_progress(task_id, 0.1, "Loading image...")

        logger.info(f"[Segmentation] Processing: {image_path}")
        image = Image.open(image_path).convert("RGB")

        if task_id:
            queue.update_progress(task_id, 0.2, "Segmenting...")

        # 执行分割
        results = self._deconstructor.run(image)

        if task_id:
            queue.update_progress(task_id, 0.8, "Generating visualization...")

        # 保存可视化
        output_name = f"result_{Path(image_path).stem}.png"
        output_path = settings.OUTPUT_DIR / output_name
        save_result_visualization(image, results, str(output_path), "Subject Segmentation")

        # 构建结果
        parts = []
        for r in results:
            part = {
                "name": r["name"],
                "score": round(r.get("score", 0), 2),
                "depth": r.get("depth", 0),
                "parent": r.get("parent", ""),
                "is_residual": r.get("is_residual", False)
            }
            if "mask" in r:
                part["mask_rle"] = mask_to_rle(r["mask"])
            parts.append(part)

        elapsed = time.time() - start_time

        if task_id:
            queue.update_progress(task_id, 1.0, "Completed!")

        logger.info(f"[Segmentation] Complete: {len(parts)} parts in {elapsed:.2f}s")

        return {
            "parts": parts,
            "total_parts": len(parts),
            "visualization": str(output_path),
            "processing_time": round(elapsed, 2),
            "steps": self._deconstructor.get_steps()[:20]
        }

    def segment_subject_async(self, image_path: str) -> str:
        """异步主体分割"""
        queue = get_task_queue()
        task_id = queue.submit_task(
            lambda tid: self.segment_subject(image_path, tid)
        )
        return task_id

    # ==================== 全粒度分割 ====================

    def segment_full_granularity(
        self,
        image_path: str,
        max_depth: int = 2,
        task_id: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        全粒度分割

        Args:
            image_path: 图像路径
            max_depth: 最大深度
            task_id: 任务ID

        Returns:
            分割结果
        """
        start_time = time.time()

        if not self._models_loaded:
            self.load_models()

        if task_id:
            queue = get_task_queue()
            queue.update_progress(task_id, 0.1, "Loading image...")

        logger.info(f"[FullGranularity] Processing: {image_path}")
        image = Image.open(image_path).convert("RGB")

        # 更新深度
        self._full_deconstructor.max_depth = min(max_depth, 2)

        if task_id:
            queue.update_progress(task_id, 0.2, "Segmenting all objects...")

        # 执行分割
        results = self._full_deconstructor.run(image)

        if task_id:
            queue.update_progress(task_id, 0.8, "Generating visualization...")

        # 保存可视化
        import uuid
        result_id = str(uuid.uuid4())
        output_name = f"full_granularity_{result_id}.png"
        output_path = settings.OUTPUT_DIR / output_name
        save_result_visualization(image, results, str(output_path), "Full Granularity Segmentation")

        # 构建结果
        parts = []
        for idx, r in enumerate(results):
            mask = r.get("mask")
            area = int(np.sum(mask > 0)) if mask is not None else 0
            parts.append({
                "id": idx + 1,
                "name": r["name"],
                "score": round(r.get("score", 0), 2),
                "depth": r.get("depth", 0),
                "parent": r.get("parent", ""),
                "area": area,
                "is_residual": r.get("is_residual", False)
            })

        elapsed = time.time() - start_time

        if task_id:
            queue.update_progress(task_id, 1.0, "Completed!")

        logger.info(f"[FullGranularity] Complete: {len(parts)} parts in {elapsed:.2f}s")

        return {
            "result_id": result_id,
            "parts": parts,
            "total_parts": len(parts),
            "visualization": str(output_path),
            "processing_time": round(elapsed, 2),
            "steps": self._full_deconstructor.get_steps()[:20]
        }

    def segment_full_granularity_async(self, image_path: str, max_depth: int = 2) -> str:
        """异步全粒度分割"""
        queue = get_task_queue()
        task_id = queue.submit_task(
            lambda tid: self.segment_full_granularity(image_path, max_depth, tid)
        )
        return task_id

    # ==================== SAM3 直接使用 ====================

    def segment_with_prompts(
        self,
        image_path: str,
        prompts: List[str],
        score_threshold: float = 0.3
    ) -> Dict[str, Any]:
        """
        使用指定提示词分割

        Args:
            image_path: 图像路径
            prompts: 提示词列表
            score_threshold: 分数阈值

        Returns:
            分割结果
        """
        if not self._models_loaded:
            self.load_models()

        logger.info(f"[SAM3Direct] Processing: {image_path}")
        image = Image.open(image_path).convert("RGB")

        self._sam.set_image(image)
        results = []

        for prompt in prompts:
            try:
                masks, boxes, scores = self._sam.segment_with_text(prompt)

                for i in range(len(scores)):
                    score = float(scores[i])
                    if score < score_threshold:
                        continue

                    mask_raw = masks[i]
                    if len(mask_raw.shape) == 3:
                        mask = (mask_raw[0] > 0).astype(np.uint8)
                    else:
                        mask = (mask_raw > 0).astype(np.uint8)

                    results.append({
                        "prompt": prompt,
                        "score": round(score, 3),
                        "area": int(np.sum(mask > 0)),
                        "mask": mask
                    })

            except Exception as e:
                logger.error(f"[SAM3Direct] Error: {e}")

        # 保存可视化
        import uuid
        result_id = str(uuid.uuid4())
        output_name = f"sam3_direct_{result_id}.png"
        output_path = settings.OUTPUT_DIR / output_name
        save_result_visualization(image, results, str(output_path), "SAM3 Direct Segmentation")

        logger.info(f"[SAM3Direct] Complete: {len(results)} masks")

        return {
            "result_id": result_id,
            "total_masks": len(results),
            "results": [{k: v for k, v in r.items() if k != "mask"} for r in results],
            "visualization": str(output_path)
        }


# 全局实例
_service: Optional[SegmentationService] = None


def get_segmentation_service() -> SegmentationService:
    """获取分割服务实例"""
    global _service
    if _service is None:
        _service = SegmentationService()
    return _service
