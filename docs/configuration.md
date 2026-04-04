# Configuration Guide

PartSegment can be configured through environment variables, configuration files, or programmatically.

## Environment Variables

All configuration options can be set via environment variables with the `PARTSEGMENT_` prefix:

```bash
# Model configuration
export PARTSEGMENT_SAM3_CHECKPOINT=/path/to/sam3.pt
export PARTSEGMENT_VLM_API_KEY=your_api_key
export PARTSEGMENT_VLM_API_BASE=https://api.openai.com/v1
export PARTSEGMENT_VLM_MODEL=gpt-4o

# Device
export PARTSEGMENT_DEVICE=cuda

# Segmentation parameters
export PARTSEGMENT_MAX_DEPTH=2
export PARTSEGMENT_MIN_AREA_RATIO=0.01
export PARTSEGMENT_IOU_THRESHOLD=0.7
export PARTSEGMENT_SAM_SCORE_THRESHOLD=0.5

# API server
export PARTSEGMENT_API_HOST=0.0.0.0
export PARTSEGMENT_API_PORT=8000
```

## Configuration File

Create a `.env` file in your project root:

```env
PARTSEGMENT_SAM3_CHECKPOINT=/path/to/sam3.pt
PARTSEGMENT_VLM_API_KEY=your_api_key
PARTSEGMENT_VLM_MODEL=gpt-4o
PARTSEGMENT_MAX_DEPTH=2
```

## Programmatic Configuration

```python
from partsegment import Config

config = Config(
    sam3_checkpoint="/path/to/sam3.pt",
    vlm_api_key="your_api_key",
    vlm_model="gpt-4o",
    max_depth=2,
    min_area_ratio=0.01,
    iou_threshold=0.7,
    device="cuda"
)
```

## Configuration Options

### Model Settings

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `sam3_checkpoint` | Path | None | Path to SAM3 model checkpoint |
| `vlm_api_key` | str | None | VLM API key |
| `vlm_api_base` | str | `https://api.openai.com/v1` | VLM API base URL |
| `vlm_model` | str | `gpt-4o` | VLM model name |
| `device` | str | `cuda` | Device for inference |

### Segmentation Parameters

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `max_depth` | int | 2 | Maximum recursion depth (0-5) |
| `min_area_ratio` | float | 0.01 | Minimum area ratio for valid segment |
| `iou_threshold` | float | 0.7 | IoU threshold for deduplication |
| `sam_score_threshold` | float | 0.5 | Confidence threshold for SAM |

### Limits

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `max_categories` | int | 10 | Maximum object categories per image |
| `max_instances_per_category` | int | 5 | Maximum instances per category |

### Timeout Settings

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `task_timeout` | int | 300 | Task timeout in seconds |
| `request_timeout` | int | 60 | Request timeout in seconds |

## Terminal Parts and Blocklist

### Terminal Parts

Parts that stop recursive segmentation:

```python
config = Config(
    terminal_parts=[
        "body", "fuselage", "frame", "hull", "torso",
        "base", "foundation", "trunk", "stem"
    ]
)
```

### Blocklist

Parts that are never segmented:

```python
config = Config(
    blocklist=[
        "texture", "pattern", "surface", "color", "material",
        "reflection", "shadow", "light", "background", "blur"
    ]
)
```

## Custom VLM Provider

To use a custom VLM provider:

```python
config = Config(
    vlm_api_key="your_key",
    vlm_api_base="https://your-provider.com/v1",
    vlm_model="your-model-name"
)
```

Any OpenAI-compatible API should work.
