# Quick Start Guide

## Basic Segmentation

### Python API

```python
from partsegment import SAM3Segmenter, VLMPlanner, Config
from PIL import Image

# Create configuration
config = Config(
    sam3_checkpoint="path/to/sam3.pt",
    vlm_api_key="your_api_key",
    max_depth=2  # Hierarchical depth
)

# Initialize models
segmenter = SAM3Segmenter(config)
planner = VLMPlanner(config)

# Load image
image = Image.open("your_image.jpg")

# Run hierarchical segmentation
results = segmenter.segment_hierarchical(image, planner)

# View results
for result in results:
    print(f"{result.label}")
    print(f"  Area: {result.area} pixels")
    print(f"  Score: {result.score:.2f}")
    print(f"  Box: {result.box}")
```

### Command Line

```bash
# Basic segmentation
partsegment segment image.jpg --output result/

# With options
partsegment segment image.jpg --output result/ --max-depth 2
```

### REST API

Start the server:

```bash
partsegment-server
```

Upload and segment:

```python
import requests

# Upload image
with open("image.jpg", "rb") as f:
    response = requests.post(
        "http://localhost:8000/api/v1/upload",
        files={"file": f}
    )
file_id = response.json()["file_id"]

# Start segmentation
response = requests.post(
    "http://localhost:8000/api/v1/segment",
    params={"file_id": file_id, "max_depth": 2}
)
task_id = response.json()["task_id"]

# Poll for results
import time
while True:
    response = requests.get(f"http://localhost:8000/api/v1/tasks/{task_id}")
    status = response.json()["status"]
    
    if status == "completed":
        result = requests.get(
            f"http://localhost:8000/api/v1/tasks/{task_id}/result"
        ).json()
        break
    elif status == "failed":
        raise Exception("Segmentation failed")
    
    time.sleep(1)

print(f"Found {result['total_parts']} parts")
for part in result["parts"]:
    print(f"  - {part['label']}: {part['score']:.2f}")
```

## Visualization

```python
from partsegment.utils.image_utils import create_visualization, save_image

# Create visualization
masks = [r.mask for r in results]
labels = [r.label for r in results]
viz = create_visualization(image, masks, labels)

# Save
save_image(viz, "output/visualization.png")
```

## Next Steps

- [Configuration](configuration.md) - Customize segmentation parameters
- [API Reference](api.md) - Complete API documentation
- [Examples](../examples/) - More usage examples
