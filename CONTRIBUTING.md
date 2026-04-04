# Contributing to PartSegment

Thank you for your interest in contributing to PartSegment! This document provides guidelines and instructions for contributing.

## Code of Conduct

By participating in this project, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md).

## How to Contribute

### Reporting Bugs

1. Check if the bug has already been reported in [Issues](https://github.com/idealizing/PartSegment/issues)
2. If not, create a new issue using the [Bug Report template](.github/ISSUE_TEMPLATE/bug_report.md)
3. Include as much detail as possible

### Suggesting Features

1. Check if the feature has already been suggested
2. Create a new issue using the [Feature Request template](.github/ISSUE_TEMPLATE/feature_request.md)
3. Describe the feature and its use case

### Pull Requests

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Make your changes
4. Run tests (`pytest`)
5. Commit your changes (`git commit -m 'Add amazing feature'`)
6. Push to the branch (`git push origin feature/amazing-feature`)
7. Open a Pull Request

## Development Setup

### Prerequisites

- Python 3.8+
- Node.js 16+ (for frontend)
- Git

### Installation

```bash
# Clone your fork
git clone https://github.com/YOUR_USERNAME/PartSegment.git
cd PartSegment

# Create virtual environment
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate

# Install development dependencies
pip install -e ".[dev]"

# Install frontend dependencies
cd frontend
npm install
```

### Running Tests

```bash
# Run all tests
pytest

# Run with coverage
pytest --cov=partsegment --cov-report=html

# Run specific test file
pytest tests/test_config.py
```

### Code Style

We use the following tools for code quality:

- **black**: Code formatting
- **isort**: Import sorting
- **flake8**: Linting
- **mypy**: Type checking

Run them before committing:

```bash
# Format code
black src tests
isort src tests

# Check linting
flake8 src tests

# Type check
mypy src
```

### Pre-commit Hooks

We use pre-commit to run checks automatically:

```bash
pip install pre-commit
pre-commit install
```

## Project Structure

```
PartSegment/
├── src/partsegment/    # Core library
│   ├── core/           # Configuration and logging
│   ├── models/         # SAM3 and VLM models
│   ├── api/            # REST API routes
│   ├── services/       # Business logic
│   └── utils/          # Utilities
├── backend/            # Backend server entry point
├── frontend/           # React frontend
├── tests/              # Test suite
├── docs/               # Documentation
├── examples/           # Example scripts
├── docker/             # Docker configuration
└── scripts/            # Utility scripts
```

## Coding Guidelines

### Python

- Follow PEP 8 style guide
- Use type hints for all public functions
- Write docstrings for all public modules, functions, classes, and methods
- Keep functions focused and small
- Write unit tests for new functionality

### Documentation

- Update README.md if needed
- Update API documentation for new endpoints
- Add examples for new features

### Commit Messages

Follow conventional commits:

- `feat:` New feature
- `fix:` Bug fix
- `docs:` Documentation changes
- `style:` Code style changes (formatting, etc.)
- `refactor:` Code refactoring
- `test:` Adding or updating tests
- `chore:` Maintenance tasks

Example: `feat: add support for custom VLM providers`

## Questions?

Feel free to open an issue or start a discussion on GitHub.

Thank you for contributing! 🎉
