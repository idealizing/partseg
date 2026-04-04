"""
API server for PartSegment.
"""

from contextlib import asynccontextmanager
from typing import Optional

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from partsegment import __version__
from partsegment.api.routes import router
from partsegment.core.config import Config
from partsegment.core.logging import logger


def create_app(config: Optional[Config] = None) -> FastAPI:
    """Create FastAPI application.
    
    Args:
        config: PartSegment configuration.
        
    Returns:
        FastAPI application.
    """
    if config is None:
        config = Config()
    
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        """Application lifespan."""
        logger.info(f"Starting PartSegment API v{__version__}")
        yield
        logger.info("Shutting down PartSegment API")
    
    app = FastAPI(
        title="PartSegment API",
        description="Automated part segmentation toolkit based on SAM3 and VLM",
        version=__version__,
        lifespan=lifespan
    )
    
    # CORS middleware
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    
    # Include routers
    app.include_router(router, prefix="/api/v1")
    
    return app


def main():
    """Server entry point."""
    import uvicorn
    
    app = create_app()
    
    config = Config()
    uvicorn.run(
        app,
        host=config.api_host,
        port=config.api_port
    )


# Default app instance
app = create_app()
