"""
Logging configuration for PartSegment.
"""

import logging
import sys
from pathlib import Path
from typing import Optional

from pydantic import BaseModel


class LoggingConfig(BaseModel):
    """Logging configuration."""
    
    level: str = "INFO"
    format: str = "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
    date_format: str = "%Y-%m-%d %H:%M:%S"
    log_file: Optional[Path] = None
    

def setup_logging(config: Optional[LoggingConfig] = None) -> logging.Logger:
    """Setup logging configuration.
    
    Args:
        config: Logging configuration. If None, uses defaults.
        
    Returns:
        Configured logger instance.
    """
    if config is None:
        config = LoggingConfig()
    
    logger = logging.getLogger("partsegment")
    logger.setLevel(getattr(logging, config.level.upper()))
    
    # Clear existing handlers
    logger.handlers.clear()
    
    # Console handler
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(getattr(logging, config.level.upper()))
    console_formatter = logging.Formatter(
        config.format,
        datefmt=config.date_format
    )
    console_handler.setFormatter(console_formatter)
    logger.addHandler(console_handler)
    
    # File handler (if specified)
    if config.log_file:
        config.log_file.parent.mkdir(parents=True, exist_ok=True)
        file_handler = logging.FileHandler(config.log_file)
        file_handler.setLevel(getattr(logging, config.level.upper()))
        file_handler.setFormatter(console_formatter)
        logger.addHandler(file_handler)
    
    return logger


# Default logger
logger = setup_logging()
