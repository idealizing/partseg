# PartSegment Documentation

Welcome to PartSegment documentation!

## Installation

```bash
pip install partsegment
```

## Quick Start

### Basic Usage

```python
from partsegment import SAM3Segmenter, VLMPlanner, Config
from PIL import Image

# Configure
config = Config(
    sam3_checkpoint="path/to/sam3.pt",
    vlm_api_key="your_api_key"
)

# Initialize
segmenter = SAM3Segmenter(config)
planner = VLMPlanner(config)

# Segment
image = Image.open("image.jpg")
results = segmenter.segment_hierarchical(image, planner)

for result in results:
    print(f"{result.label}: {result.area} pixels, score={result.score:.2f}")
```

### API Server

```bash
# Start server
partsegment-server

# Or with custom settings
partsegment-server --host 0.0.0.0 --port 8080
```

## User Guide

- [Installation](installation.md)
- [Quick Start](quickstart.md)
- [Configuration](configuration.md)
- [API Reference](api.md)
- [Deployment](deployment.md)

## Advanced Topics

- [Custom VLM Integration](custom_vlm.md)
- [Performance Tuning](performance.md)
- [Extending PartSegment](extending.md)
