"""配置模块"""
import os
from pathlib import Path
from typing import List, Optional
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """应用配置"""

    # 基础路径 - src/partsegment/core/config.py -> 项目根目录
    BASE_DIR: Path = Path(__file__).parent.parent.parent.parent
    DATA_DIR: Path = BASE_DIR / "data"
    UPLOAD_DIR: Path = DATA_DIR / "uploads"
    OUTPUT_DIR: Path = DATA_DIR / "output"
    CACHE_DIR: Path = DATA_DIR / "cache"
    LOGS_DIR: Path = DATA_DIR / "logs"

    # SAM3 模型配置
    SAM3_CHECKPOINT: str = ""

    # VLM 配置 (支持 GLM-4V-Flash 等 OpenAI 兼容 API)
    VLM_API_KEY: str = ""
    VLM_MODEL: str = "GLM-4V-Flash"
    VLM_BASE_URL: str = "https://llmapi.paratera.com/v1/chat/completions"

    # 图像生成配置
    IMAGE_GEN_API_URL: str = "https://llmapi.paratera.com/v1/images/generations"
    IMAGE_GEN_MODEL: str = "GLM-CogView3-Flash"

    # 设备配置
    DEVICE: str = "cuda" if os.environ.get("CUDA_VISIBLE_DEVICES") else "cpu"

    # 分割参数
    MAX_DEPTH: int = 2
    MIN_AREA_RATIO: float = 0.01
    IOU_THRESHOLD: float = 0.7
    SAM_SCORE_THRESHOLD: float = 0.52

    # API 配置
    API_HOST: str = "0.0.0.0"
    API_PORT: int = 8000
    DEBUG: bool = True

    # CORS 配置
    CORS_ORIGINS: List[str] = ["http://localhost:5173", "http://localhost:3000"]

    # 任务配置
    TASK_TIMEOUT: int = 300

    class Config:
        env_file = ".env"
        case_sensitive = True

    def __init__(self, **kwargs):
        super().__init__(**kwargs)
        # 确保目录存在
        for dir_path in [self.UPLOAD_DIR, self.OUTPUT_DIR, self.CACHE_DIR, self.LOGS_DIR]:
            dir_path.mkdir(parents=True, exist_ok=True)


# 全局配置实例
settings = Settings()
