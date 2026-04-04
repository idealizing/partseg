"""Tests for configuration."""
import pytest
from partsegment.core.config import Config


def test_config_defaults():
    """Test default configuration values."""
    config = Config()
    
    assert config.max_depth == 2
    assert config.min_area_ratio == 0.01
    assert config.iou_threshold == 0.7
    assert config.sam_score_threshold == 0.5
    assert config.device == "cuda"
    assert config.api_host == "0.0.0.0"
    assert config.api_port == 8000


def test_config_terminal_set():
    """Test terminal parts set."""
    config = Config()
    
    assert "body" in config.terminal_set
    assert "torso" in config.terminal_set
    assert "nonexistent" not in config.terminal_set


def test_config_blocklist_set():
    """Test blocklist set."""
    config = Config()
    
    assert "texture" in config.blocklist_set
    assert "shadow" in config.blocklist_set


def test_config_validation():
    """Test configuration validation."""
    config = Config(
        max_depth=3,
        iou_threshold=0.8,
        device="cpu"
    )
    
    assert config.max_depth == 3
    assert config.iou_threshold == 0.8
    assert config.device == "cpu"
