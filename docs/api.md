# API Reference

## REST API

### Base URL

```
http://localhost:8000/api/v1
```

### Endpoints

#### Upload Image

```
POST /upload
```

**Request:**
- Content-Type: `multipart/form-data`
- Body: `file` (image file)

**Response:**
```json
{
  "file_id": "uuid",
  "filename": "image.jpg",
  "size": 12345
}
```

#### Start Segmentation

```
POST /segment
```

**Parameters:**
- `file_id` (string): File ID from upload
- `max_depth` (int, optional): Maximum recursion depth (default: 2)
- `hierarchical` (bool, optional): Enable hierarchical segmentation (default: true)

**Response:**
```json
{
  "task_id": "uuid",
  "status": "pending"
}
```

#### Get Task Status

```
GET /tasks/{task_id}
```

**Response:**
```json
{
  "task_id": "uuid",
  "status": "running",
  "progress": 0.5,
  "error": null
}
```

#### Get Task Result

```
GET /tasks/{task_id}/result
```

**Response:**
```json
{
  "task_id": "uuid",
  "status": "completed",
  "total_parts": 15,
  "parts": [
    {
      "label": "dog",
      "score": 0.95,
      "area": 50000,
      "depth": 0
    },
    {
      "label": "dog/head",
      "score": 0.89,
      "area": 8000,
      "depth": 1
    }
  ],
  "output_path": "/output/result.json"
}
```

#### Health Check

```
GET /health
```

**Response:**
```json
{
  "status": "healthy",
  "version": "1.0.0"
}
```

## Python API

### Config

```python
from partsegment import Config

config = Config(
    sam3_checkpoint="path/to/sam3.pt",
    vlm_api_key="your_key",
    max_depth=2
)
```

### SAM3Segmenter

```python
from partsegment import SAM3Segmenter

segmenter = SAM3Segmenter(config)

# Set image
segmenter.set_image(image)

# Text-based segmentation
masks, boxes, scores = segmenter.segment_with_text("dog")

# Point-based segmentation
mask, score = segmenter.segment_with_point((100, 100))

# Hierarchical segmentation
results = segmenter.segment_hierarchical(image, planner)
```

### VLMPlanner

```python
from partsegment import VLMPlanner

planner = VLMPlanner(config)

# Detect objects
objects = planner.detect_objects(image)

# Detect parts
parts = planner.detect_parts(image, "dog")

# Get main object
main = planner.suggest_main_object(image)

# Analyze structure
structure = planner.analyze_structure(image, "dog")
```

### Utility Functions

```python
from partsegment.utils.image_utils import (
    load_image,
    save_image,
    resize_image,
    create_visualization,
    overlay_mask
)

# Load/save
image = load_image("path/to/image.jpg")
save_image(image, "output.png")

# Resize
resized = resize_image(image, max_size=1024)

# Visualization
viz = create_visualization(image, masks, labels)

# Overlay
overlay = overlay_mask(image, mask, color=(255, 0, 0), alpha=0.5)
```
