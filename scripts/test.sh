#!/bin/bash
# Run tests with coverage

set -e

echo "Running tests..."

# Run pytest with coverage
pytest \
    --cov=partsegment \
    --cov-report=term-missing \
    --cov-report=html \
    -v \
    tests/

echo ""
echo "Coverage report: htmlcov/index.html"
