#!/bin/bash
# Build script for PartSegment

set -e

echo "Building PartSegment..."

# Clean previous builds
rm -rf dist/ build/ *.egg-info

# Build Python package
python -m build

echo "Build complete!"
ls -la dist/
