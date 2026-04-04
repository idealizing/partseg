# PartSegment

基于 SAM3 和 VLM 的自动化部件分割系统。
支持分割数据集自动化构建、图像全粒度分割等功能

## 特性

- **递归式分割**: 从整体到局部，自动识别物体层级结构
- **双模型协作**: VLM 负责理解，SAM3 负责分割
- **多种模式**: 主体分割、全粒度分割、SAM3 直接使用
- **智能去重**: 基于 IoU 的全局去重机制
- **简洁架构**: src/ 布局，模块化设计
- ![全粒度分割示意](data/output/example_full_granularityexample.png)
## 项目结构

```
PartSegment/
├── src/
│   ├── partsegment/      # Python 后端
│   │   ├── api/          # API 路由
│   │   ├── core/         # 配置和日志
│   │   ├── models/       # 核心模型
│   │   ├── services/     # 业务服务
│   │   └── utils/        # 工具函数
│   └── frontend/         # React 前端
├── data/                 # 运行时数据
├── README.md
├── pyproject.toml
├── requirements.txt
└── .env.example
```

## 快速开始

### 环境要求

- Python 3.8+
- Node.js 16+
- CUDA 11.0+ (GPU 加速)

### 安装

```bash
# 克隆项目
git clone https://github.com/idealizing/PartSegment.git
cd PartSegment

# 创建虚拟环境
python -m venv venv
source venv/bin/activate

# 安装依赖
pip install -r requirements.txt

# 配置环境变量
cp .env.example .env
# 编辑 .env 设置 VLM_API_KEY
```

### 下载模型

```bash
# 下载 SAM3 模型
huggingface-cli download facebook/sam3 --local-dir ./models/sam3
```

### 运行

```bash
# 启动后端
cd src
python -m partsegment.main

# 启动前端 (另一个终端)
cd src/frontend
npm install
npm run dev
```

访问:
- 前端: http://localhost:5173
- API 文档: http://localhost:8000/docs

## API 接口

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/v1/upload` | POST | 上传图像 |
| `/api/v1/segment` | POST | 主体分割 |
| `/api/v1/full-granularity/start` | POST | 全粒度分割 |
| `/api/v1/sam3-test/segment-direct` | POST | SAM3 直接分割 |
| `/api/v1/tasks/{task_id}` | GET | 查询任务状态 |
| `/api/v1/health` | GET | 健康检查 |

## 配置

| 参数 | 说明 |
|------|------|
| `VLM_API_KEY` | VLM API Key |
| `VLM_MODEL` | VLM 模型名称 |
| `SAM3_CHECKPOINT` | SAM3 模型路径 |
| `DEVICE` | 运行设备 (cuda/cpu) |

## 许可证

[MIT License](LICENSE)

## 致谢

- [SAM3](https://github.com/facebookresearch/segment-anything-3) - Meta AI
- [FastAPI](https://fastapi.tiangolo.com/)
- [React](https://react.dev/)
