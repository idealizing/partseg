"""Tests for SAM3 segmenter."""
import pytest
import numpy as np
from PIL import Image

from partsegment.core.config import Config
from partsegment.models.segmenter import SAM3Segmenter, SegmentResult


@pytest.fixture
def config():
    """Create test configuration."""
    return Config(device="cpu")


@pytest.fixture
def sample_image():
    """Create sample test image."""
    return Image.new("RGB", (100, 100), color="red")


def test_segment_result_creation():
    """Test SegmentResult dataclass."""
    mask = np.zeros((100, 100), dtype=bool)
    mask[25:75, 25:75] = True
    box = np.array([25, 25, 75, 75])
    
    result = SegmentResult(
        mask=mask,
        box=box,
        score=0.95,
        label="test_object"
    )
    
    assert result.label == "test_object"
    assert result.score == 0.95
    assert result.area == 2500


def test_segmenter_init(config):
    """Test segmenter initialization."""
    segmenter = SAM3Segmenter(config)
    
    assert segmenter.config == config
    assert segmenter.device == "cpu"
    assert not segmenter._initialized


def test_compute_iou():
    """Test IoU computation."""
    mask1 = np.zeros((100, 100), dtype=bool)
    mask1[0:50, 0:50] = True
    
    mask2 = np.zeros((100, 100), dtype=bool)
    mask2[25:75, 25:75] = True
    
    iou = SAM3Segmenter._compute_iou(mask1, mask2)
    
    # Intersection: 25x25 = 625
    # Union: 2500 + 2500 - 625 = 4375
    # IoU: 625 / 4375 = 0.143
    assert 0.14 < iou < 0.15


def test_compute_iou_no_overlap():
    """Test IoU with no overlap."""
    mask1 = np.zeros((100, 100), dtype=bool)
    mask1[0:25, 0:25] = True
    
    mask2 = np.zeros((100, 100), dtype=bool)
    mask2[75:100, 75:100] = True
    
    iou = SAM3Segmenter._compute_iou(mask1, mask2)
    assert iou == 0.0


def test_compute_iou_identical():
    """Test IoU with identical masks."""
    mask = np.zeros((100, 100), dtype=bool)
    mask[25:75, 25:75] = True
    
    iou = SAM3Segmenter._compute_iou(mask, mask)
    assert iou == 1.0
