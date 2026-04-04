"""
Segmentation service for processing tasks.
"""

import asyncio
import uuid
from dataclasses import dataclass, field
from datetime import datetime
from enum import Enum
from typing import Dict, List, Optional

from PIL import Image

from partsegment.core.config import Config
from partsegment.core.logging import logger
from partsegment.models.segmenter import SAM3Segmenter, SegmentResult
from partsegment.models.vlm_planner import VLMPlanner


class TaskStatus(str, Enum):
    """Task status enumeration."""
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"


@dataclass
class Task:
    """Segmentation task.
    
    Attributes:
        task_id: Unique task identifier.
        file_id: ID of the input file.
        status: Current task status.
        progress: Progress percentage (0.0 - 1.0).
        result: Segmentation result (when completed).
        error: Error message (when failed).
        created_at: Task creation time.
        updated_at: Last update time.
    """
    task_id: str
    file_id: str
    status: TaskStatus = TaskStatus.PENDING
    progress: float = 0.0
    result: List[SegmentResult] = field(default_factory=list)
    error: Optional[str] = None
    created_at: datetime = field(default_factory=datetime.now)
    updated_at: datetime = field(default_factory=datetime.now)


class SegmentationService:
    """Service for managing segmentation tasks.
    
    This service handles task creation, execution, and result
    management for image segmentation.
    
    Example:
        >>> from partsegment.services import SegmentationService
        >>> from partsegment import Config
        >>> 
        >>> config = Config()
        >>> service = SegmentationService(config)
        >>> task = service.create_task("file_id")
        >>> result = service.wait_for_completion(task.task_id)
    """
    
    def __init__(self, config: Config):
        """Initialize segmentation service.
        
        Args:
            config: PartSegment configuration.
        """
        self.config = config
        self._tasks: Dict[str, Task] = {}
        self._segmenter: Optional[SAM3Segmenter] = None
        self._vlm_planner: Optional[VLMPlanner] = None
    
    def create_task(self, file_id: str) -> Task:
        """Create a new segmentation task.
        
        Args:
            file_id: ID of the file to segment.
            
        Returns:
            Created task.
        """
        task_id = str(uuid.uuid4())
        task = Task(task_id=task_id, file_id=file_id)
        self._tasks[task_id] = task
        
        logger.info(f"Created task {task_id} for file {file_id}")
        return task
    
    def get_task(self, task_id: str) -> Optional[Task]:
        """Get task by ID.
        
        Args:
            task_id: Task ID.
            
        Returns:
            Task if found, None otherwise.
        """
        return self._tasks.get(task_id)
    
    async def execute_task(
        self,
        task_id: str,
        image: Image.Image,
        max_depth: Optional[int] = None
    ) -> Task:
        """Execute segmentation task.
        
        Args:
            task_id: Task ID.
            image: Image to segment.
            max_depth: Maximum recursion depth.
            
        Returns:
            Updated task.
        """
        task = self.get_task(task_id)
        if not task:
            raise ValueError(f"Task {task_id} not found")
        
        task.status = TaskStatus.RUNNING
        task.updated_at = datetime.now()
        
        try:
            # Initialize models if needed
            if self._segmenter is None:
                self._segmenter = SAM3Segmenter(self.config)
            if self._vlm_planner is None:
                self._vlm_planner = VLMPlanner(self.config)
            
            # Execute segmentation
            task.progress = 0.1
            task.updated_at = datetime.now()
            
            result = self._segmenter.segment_hierarchical(
                image, self._vlm_planner, max_depth
            )
            
            task.result = result
            task.status = TaskStatus.COMPLETED
            task.progress = 1.0
            task.updated_at = datetime.now()
            
            logger.info(f"Task {task_id} completed with {len(result)} segments")
            
        except Exception as e:
            task.status = TaskStatus.FAILED
            task.error = str(e)
            task.updated_at = datetime.now()
            
            logger.error(f"Task {task_id} failed: {e}")
        
        return task
    
    async def wait_for_completion(
        self,
        task_id: str,
        timeout: Optional[float] = None
    ) -> Task:
        """Wait for task completion.
        
        Args:
            task_id: Task ID.
            timeout: Timeout in seconds.
            
        Returns:
            Completed task.
            
        Raises:
            TimeoutError: If task doesn't complete within timeout.
        """
        if timeout is None:
            timeout = self.config.task_timeout
        
        start_time = asyncio.get_event_loop().time()
        
        while True:
            task = self.get_task(task_id)
            if not task:
                raise ValueError(f"Task {task_id} not found")
            
            if task.status in (TaskStatus.COMPLETED, TaskStatus.FAILED):
                return task
            
            elapsed = asyncio.get_event_loop().time() - start_time
            if elapsed > timeout:
                raise TimeoutError(f"Task {task_id} timed out")
            
            await asyncio.sleep(0.5)
    
    def list_tasks(self, limit: int = 100) -> List[Task]:
        """List all tasks.
        
        Args:
            limit: Maximum number of tasks to return.
            
        Returns:
            List of tasks.
        """
        tasks = list(self._tasks.values())
        tasks.sort(key=lambda t: t.created_at, reverse=True)
        return tasks[:limit]
    
    def delete_task(self, task_id: str) -> bool:
        """Delete a task.
        
        Args:
            task_id: Task ID.
            
        Returns:
            True if deleted, False if not found.
        """
        if task_id in self._tasks:
            del self._tasks[task_id]
            logger.info(f"Deleted task {task_id}")
            return True
        return False
