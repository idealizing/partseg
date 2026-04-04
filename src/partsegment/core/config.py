"""
Configuration management for PartSegment.
"""

from pathlib import Path
from typing import List, Optional

from pydantic import Field
from pydantic_settings import BaseSettings


class Config(BaseSettings):
    """PartSegment configuration.
    
    Attributes:
        sam3_checkpoint: Path to SAM3 model checkpoint.
        vlm_api_key: API key for VLM service.
        vlm_api_base: Base URL for VLM API.
        vlm_model: VLM model name.
        device: Device for inference (cuda/cpu).
        max_depth: Maximum recursion depth for hierarchical segmentation.
        min_area_ratio: Minimum area ratio for a valid segment.
        iou_threshold: IoU threshold for deduplication.
        sam_score_threshold: Confidence threshold for SAM predictions.
        terminal_parts: Set of terminal part names to stop recursion.
        blocklist: Set of blocked part names.
    """
    
    # Model paths
    sam3_checkpoint: Optional[Path] = Field(
        default=None,
        description="Path to SAM3 model checkpoint"
    )
    
    # VLM configuration
    vlm_api_key: Optional[str] = Field(
        default=None,
        description="API key for VLM service"
    )
    vlm_api_base: str = Field(
        default="https://api.openai.com/v1",
        description="Base URL for VLM API"
    )
    vlm_model: str = Field(
        default="gpt-4o",
        description="VLM model name"
    )
    
    # Device
    device: str = Field(
        default="cuda",
        description="Device for inference"
    )
    
    # Segmentation parameters
    max_depth: int = Field(
        default=2,
        ge=0,
        le=5,
        description="Maximum recursion depth"
    )
    min_area_ratio: float = Field(
        default=0.01,
        ge=0.0,
        le=1.0,
        description="Minimum area ratio for valid segment"
    )
    iou_threshold: float = Field(
        default=0.7,
        ge=0.0,
        le=1.0,
        description="IoU threshold for deduplication"
    )
    sam_score_threshold: float = Field(
        default=0.5,
        ge=0.0,
        le=1.0,
        description="Confidence threshold for SAM"
    )
    
    # Limits
    max_categories: int = Field(
        default=10,
        ge=1,
        description="Maximum number of object categories"
    )
    max_instances_per_category: int = Field(
        default=5,
        ge=1,
        description="Maximum instances per category"
    )
    
    # Terminal parts and blocklist
    terminal_parts: List[str] = Field(
        default=[
            "body", "fuselage", "frame", "hull", "torso",
            "base", "foundation", "trunk", "stem"
        ],
        description="Terminal part names to stop recursion"
    )
    blocklist: List[str] = Field(
        default=[
            "texture", "pattern", "surface", "color", "material",
            "reflection", "shadow", "light", "background", "blur",
            "edge", "corner", "line", "curve", "shape"
        ],
        description="Blocked part names"
    )
    
    # API server
    api_host: str = Field(
        default="0.0.0.0",
        description="API server host"
    )
    api_port: int = Field(
        default=8000,
        ge=1,
        le=65535,
        description="API server port"
    )
    
    # Timeouts
    task_timeout: int = Field(
        default=300,
        ge=1,
        description="Task timeout in seconds"
    )
    request_timeout: int = Field(
        default=60,
        ge=1,
        description="Request timeout in seconds"
    )
    
    class Config:
        env_prefix = "PARTSEGMENT_"
        env_file = ".env"
        extra = "ignore"
    
    @property
    def terminal_set(self) -> set:
        """Get terminal parts as a set."""
        return set(self.terminal_parts)
    
    @property
    def blocklist_set(self) -> set:
        """Get blocklist as a set."""
        return set(self.blocklist)
