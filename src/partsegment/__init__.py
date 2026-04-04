"""
PartSegment - 基于 SAM3 和 VLM 的自动化部件分割系统
"""
from .core import settings, logger
from .models import VLMPlanner, SAM3Segmenter, RecursiveDeconstructor, FullGranularityDeconstructor
from .services import SegmentationService, get_segmentation_service
from .api import router

__version__ = "2.0.0"
__author__ = "PartSegment Team"

__all__ = [
    # Core
    "settings",
    "logger",
    # Models
    "VLMPlanner",
    "SAM3Segmenter",
    "RecursiveDeconstructor",
    "FullGranularityDeconstructor",
    # Services
    "SegmentationService",
    "get_segmentation_service",
    # API
    "router",
]
