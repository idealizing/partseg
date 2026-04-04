# Installation Guide

## Requirements

- Python 3.8+
- PyTorch 1.9+
- CUDA 11.0+ (for GPU acceleration)

## Install from PyPI

```bash
pip install partsegment
```

## Install from Source

```bash
git clone https://github.com/partsegment/partsegment.git
cd PartSegment
pip install -e ".[all]"
```

## Install with Specific Extras

```bash
# Development dependencies
pip install partsegment[dev]

# Documentation dependencies
pip install partsegment[docs]

# API dependencies
pip install partsegment[api]
```

## Docker Installation

```bash
# Pull image
docker pull partsegment/partsegment:latest

# Run with Docker Compose
git clone https://github.com/idealizing/PartSegment.git
cd PartSegment/docker
docker-compose up -d
```

## Verify Installation

```bash
python -c "import partsegment; print(partsegment.__version__)"
```

## Model Setup

### SAM3 Model

Download the SAM3 checkpoint:

```bash
# Download SAM3 checkpoint
wget https://dl.fbaipublicfiles.com/segment_anything_3/sam3.pt -P ~/.cache/partsegment/
```

Or set the path in your environment:

```bash
export PARTSEGMENT_SAM3_CHECKPOINT=/path/to/sam3.pt
```

### VLM API

PartSegment supports any OpenAI-compatible VLM API. Set your API key:

```bash
export PARTSEGMENT_VLM_API_KEY=your_api_key
export PARTSEGMENT_VLM_API_BASE=https://api.openai.com/v1
export PARTSEGMENT_VLM_MODEL=gpt-4o
```

## Troubleshooting

### CUDA Issues

If you encounter CUDA errors:

```bash
# Check CUDA version
nvidia-smi

# Install matching PyTorch
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu121
```

### Import Errors

If you get import errors for SAM3:

```bash
# Install SAM3 from source
pip install git+https://github.com/facebook/segment-anything-3.git
```
