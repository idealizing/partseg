"""API 数据模型"""
from typing import List, Optional, Dict, Any
from pydantic import BaseModel


class UploadResponse(BaseModel):
    """上传响应"""
    file_id: str
    filename: str
    width: int
    height: int
    size: int


class SegmentRequest(BaseModel):
    """分割请求"""
    file_id: Optional[str] = None
    image_path: Optional[str] = None
    mode: str = "subject"  # subject, full_granularity, direct
    prompts: Optional[List[str]] = None  # direct 模式使用
    max_depth: int = 2
    score_threshold: float = 0.3
    vlm_api_key: Optional[str] = None


class SegmentResponse(BaseModel):
    """分割响应"""
    task_id: str
    status: str
    message: str


class PartInfo(BaseModel):
    """部件信息"""
    id: Optional[int] = None
    name: str
    score: float
    depth: int
    parent: str
    area: Optional[int] = None
    is_residual: bool = False


class StepInfo(BaseModel):
    """步骤信息"""
    step: int
    type: str
    title: str


class TaskStatusResponse(BaseModel):
    """任务状态响应"""
    task_id: str
    status: str
    progress: float
    message: str
    created_at: float
    completed_at: Optional[float] = None


class TaskResultResponse(BaseModel):
    """任务结果响应"""
    task_id: str
    status: str
    total_parts: int
    parts: List[PartInfo]
    visualization: str
    processing_time: float
    steps: Optional[List[StepInfo]] = None


class HealthResponse(BaseModel):
    """健康检查响应"""
    status: str
    models_loaded: bool
    device: str
    version: str


class VLMConfig(BaseModel):
    """VLM 配置"""
    api_key: Optional[str] = None
    model: Optional[str] = None
    base_url: Optional[str] = None
