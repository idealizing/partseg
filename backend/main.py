# Backend server entry point
"""Backend server for PartSegment."""

import uvicorn
from partsegment.server import create_app
from partsegment.core.config import Config

config = Config()
app = create_app(config)

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host=config.api_host,
        port=config.api_port,
        reload=True
    )
