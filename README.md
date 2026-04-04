# PartSegment

[![License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Python](https://img.shields.io/badge/python-3.8%2B-brightgreen.svg)](https://www.python.org/)
[![PyTorch](https://img.shields.io/badge/pytorch-1.9%2B-orange.svg)](https://pytorch.org/)
[![Code style: black](https://img.shields.io/badge/code%20style-black-000000.svg)](https://github.com/psf/black)

**基于 SAM3 和 VLM 的自动化部件分割系统**

PartSegment 是一个强大的图像部件分割工具包，利用 SAM3 (Segment Anything Model 3) 和视觉语言模型 (VLM) 实现层次化的物体部件分解。

## ✨ 核心特性

- 🔍 **层次化分割** - 从整体到局部，自动识别物体的层级结构
- 🤖 **双模型协作** - VLM 负责语义理解，SAM3 负责精确分割
- 🎯 **智能去重** - 基于 IoU 的全局去重机制，避免重复分割
- 🔄 **残差处理** - 自动填充未被识别的区域
- 🚀 **高性能后端** - FastAPI 异步服务，支持任务队列
- 💻 **现代前端** - React + Vite 构建的 Web 界面
- 🐳 **容器化部署** - 完整的 Docker 支持

## 📦 安装

### 从 PyPI 安装 (推荐)

```bash
pip install partsegment
```

### 从源码安装

```bash
git clone https://github.com/idealizing/PartSegment.git
cd PartSegment
pip install -e ".[all]"
```

### Docker 安装

```bash
docker pull partsegment/partsegment:latest
```

## 🚀 快速开始

### 命令行使用

```bash
# 基础分割
partsegment segment image.jpg --output result/

# 层次化分割
partsegment segment image.jpg --hierarchical --max-depth 2

# 启动 API 服务
partsegment-server --host 0.0.0.0 --port 8000
```

### Python API

```python
from partsegment import SAM3Segmenter, VLMPlanner, Config

# 配置
config = Config(
    sam3_checkpoint="path/to/sam3.pt",
    vlm_api_key="your_api_key",
    max_depth=2,
)

# 初始化
segmenter = SAM3Segmenter(config)
planner = VLMPlanner(config)

# 执行分割
from PIL import Image
image = Image.open("image.jpg")
result = segmenter.segment_hierarchical(image, planner)
```

### REST API

```python
import requests

# 上传图像
files = {'file': open('image.jpg', 'rb')}
resp = requests.post('http://localhost:8000/api/v1/upload', files=files)
file_id = resp.json()['file_id']

# 开始分割
resp = requests.post('http://localhost:8000/api/v1/segment', params={'file_id': file_id})
task_id = resp.json()['task_id']

# 获取结果
result = requests.get(f'http://localhost:8000/api/v1/tasks/{task_id}/result').json()
```

## 🏗️ 项目结构

```
PartSegment/
├── src/partsegment/       # 核心 Python 包
│   ├── core/              # 配置和日志
│   ├── models/            # SAM3 和 VLM 模型
│   ├── api/               # REST API 路由
│   ├── services/          # 业务逻辑
│   └── utils/             # 工具函数
├── backend/               # 后端服务入口
├── frontend/              # React 前端
├── tests/                 # 测试套件
├── docs/                  # 文档
├── examples/              # 示例代码
├── docker/                # Docker 配置
└── scripts/               # 辅助脚本
```

## 📖 文档

- [安装指南](docs/installation.md)
- [快速入门](docs/quickstart.md)
- [API 参考](docs/api.md)
- [配置说明](docs/configuration.md)
- [部署指南](docs/deployment.md)

## 🛠️ 开发

```bash
# 安装开发依赖
pip install -e ".[dev]"

# 运行测试
pytest

# 代码格式化
black src tests
isort src tests

# 类型检查
mypy src
```

## 🤝 贡献

欢迎贡献！请查看 [贡献指南](CONTRIBUTING.md)。

## 📄 许可证

本项目采用 MIT 许可证 - 详见 [LICENSE](LICENSE) 文件。

## 🙏 致谢

- [SAM3](https://github.com/facebook/segment-anything-3) - Meta AI
- [FastAPI](https://fastapi.tiangolo.com/) - FastAPI Team
- [React](https://react.dev/) - Meta

## 📧 联系

- 问题反馈: [GitHub Issues](https://github.com/idealizing/PartSegment/issues)
- 讨论交流: [GitHub Discussions](https://github.com/idealizing/PartSegment/discussions)
