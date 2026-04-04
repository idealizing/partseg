"""日志模块"""
import logging
import sys
from pathlib import Path
from datetime import datetime
from typing import Optional

from .config import settings


def setup_logger(
    name: str = "partsegment",
    level: int = logging.INFO,
    log_file: Optional[Path] = None
) -> logging.Logger:
    """设置日志器"""

    logger = logging.getLogger(name)
    logger.setLevel(level)

    # 避免重复添加 handler
    if logger.handlers:
        return logger

    # 日志格式
    formatter = logging.Formatter(
        fmt="%(asctime)s | %(levelname)-8s | %(name)s | %(message)s",
        datefmt="%Y-%m-%d %H:%M:%S"
    )

    # 控制台输出
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(level)
    console_handler.setFormatter(formatter)
    logger.addHandler(console_handler)

    # 文件输出
    if log_file is None:
        log_file = settings.LOGS_DIR / f"app_{datetime.now().strftime('%Y%m%d')}.log"

    if log_file:
        file_handler = logging.FileHandler(log_file, encoding="utf-8")
        file_handler.setLevel(level)
        file_handler.setFormatter(formatter)
        logger.addHandler(file_handler)

    return logger


# 全局日志实例
logger = setup_logger()
