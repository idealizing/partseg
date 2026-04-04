"""
PartSegment - A powerful part segmentation toolkit based on SAM3 and VLM.

PartSegment provides automatic object decomposition through hierarchical
part segmentation using SAM3 and Vision-Language Models.
"""

__version__ = "1.0.0"
__author__ = "idealizing"
__email__ = "idealizing@users.noreply.github.com"

from partsegment.core.config import Config
from partsegment.models.segmenter import SAM3Segmenter
from partsegment.models.vlm_planner import VLMPlanner

__all__ = [
    "__version__",
    "__author__",
    "__email__",
    "Config",
    "SAM3Segmenter",
    "VLMPlanner",
]
