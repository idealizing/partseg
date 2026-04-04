# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added
- Initial open source release

## [1.0.0] - 2026-04-04

### Added

**Core Features**
- SAM3-based pixel-level image segmentation
- Vision-Language Model (VLM) integration for part recognition
- Three-level hierarchical recursive segmentation structure
- Automatic part discovery and decomposition

**Architecture**
- FastAPI backend with async task processing
- React + Vite frontend web interface
- RESTful API with comprehensive endpoints
- Task queue for long-running segmentation jobs

**Segmentation Features**
- Text-prompt based segmentation
- Point-prompt based segmentation
- Multi-object segmentation
- Hierarchical part decomposition (configurable depth)

**Safety Mechanisms**
- Recursive depth limit
- Task queue timeout
- Global request timeout
- Terminal parts list to prevent over-segmentation
- Object count limits

**Deployment**
- Docker support with Docker Compose
- GPU acceleration support
- Kubernetes-ready configuration

**Documentation**
- Installation guide
- Quick start guide
- API reference
- Configuration guide
- Deployment guide

[Unreleased]: https://github.com/idealizing/PartSegment/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/idealizing/PartSegment/releases/tag/v1.0.0
