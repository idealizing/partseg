"""
PartSegment FastAPI 应用入口
"""
import sys
import time
from pathlib import Path
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi import HTTPException

# 添加项目路径 - src/partsegment/main.py -> src/
project_root = Path(__file__).parent.parent
sys.path.insert(0, str(project_root))

from partsegment.core.config import settings
from partsegment.core.logging import logger
from partsegment.api.router import router as api_router
from partsegment.services import get_segmentation_service


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    # Startup
    logger.info("=" * 50)
    logger.info("PartSegment Service Starting...")
    logger.info(f"  Device: {settings.DEVICE}")
    logger.info(f"  Output: {settings.OUTPUT_DIR}")
    logger.info(f"  Upload: {settings.UPLOAD_DIR}")
    logger.info("=" * 50)

    # 预加载模型
    try:
        logger.info("Preloading models...")
        service = get_segmentation_service()
        service.load_models()
        logger.info("✅ Models preloaded")
    except Exception as e:
        logger.warning(f"⚠️  Failed to preload models: {e}")

    yield

    # Shutdown
    logger.info("Service shutting down...")
    from partsegment.services.task_queue import get_task_queue
    get_task_queue().shutdown()
    logger.info("✅ Shutdown complete")


# 创建应用
app = FastAPI(
    title="PartSegment API",
    description="基于 SAM3 和 VLM 的自动化部件分割系统",
    version="2.0.0",
    lifespan=lifespan
)

# CORS 中间件
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 注册路由
app.include_router(api_router, prefix="/api/v1")


# 全局异常处理
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.error(f"Global exception: {exc}", exc_info=True)
    return JSONResponse(
        status_code=500,
        content={
            "error": "Internal Server Error",
            "message": str(exc),
            "path": request.url.path
        }
    )


@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException):
    logger.warning(f"HTTP exception: {exc.status_code} - {exc.detail}")
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "error": exc.detail,
            "message": exc.detail,
            "path": request.url.path
        }
    )


# 根路由
@app.get("/")
async def root():
    return {
        "name": "PartSegment API",
        "version": "2.0.0",
        "docs": "/docs",
        "health": "/api/v1/health"
    }


# 直接运行
if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "main:app",
        host=settings.API_HOST,
        port=settings.API_PORT,
        reload=settings.DEBUG
    )
