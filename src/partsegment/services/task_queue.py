"""任务队列模块"""
import time
import threading
from typing import Dict, Optional, Callable, Any
from dataclasses import dataclass, field
from enum import Enum
from concurrent.futures import ThreadPoolExecutor

from ..core.logging import logger


class TaskStatus(Enum):
    """任务状态"""
    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


@dataclass
class Task:
    """任务"""
    task_id: str
    status: TaskStatus = TaskStatus.PENDING
    progress: float = 0.0
    message: str = ""
    result: Optional[Dict[str, Any]] = None
    error: Optional[str] = None
    created_at: float = field(default_factory=time.time)
    completed_at: Optional[float] = None


class TaskQueue:
    """任务队列"""

    def __init__(self, max_workers: int = 4):
        self._tasks: Dict[str, Task] = {}
        self._executor = ThreadPoolExecutor(max_workers=max_workers)
        self._lock = threading.Lock()
        logger.info(f"[TaskQueue] Initialized with {max_workers} workers")

    def submit_task(
        self,
        func: Callable,
        *args,
        **kwargs
    ) -> str:
        """
        提交任务

        Args:
            func: 任务函数，第一个参数是 task_id
            *args, **kwargs: 函数参数

        Returns:
            task_id
        """
        import uuid
        task_id = str(uuid.uuid4())

        with self._lock:
            self._tasks[task_id] = Task(task_id=task_id)

        def wrapper():
            try:
                self._update_task(task_id, TaskStatus.PROCESSING, 0.0, "Starting...")

                # 调用任务函数
                result = func(task_id, *args, **kwargs)

                self._update_task(
                    task_id,
                    TaskStatus.COMPLETED,
                    1.0,
                    "Completed",
                    result=result
                )

            except Exception as e:
                logger.error(f"[TaskQueue] Task {task_id} failed: {e}")
                self._update_task(
                    task_id,
                    TaskStatus.FAILED,
                    0.0,
                    str(e),
                    error=str(e)
                )

        self._executor.submit(wrapper)
        return task_id

    def get_task(self, task_id: str) -> Optional[Task]:
        """获取任务"""
        with self._lock:
            return self._tasks.get(task_id)

    def update_progress(
        self,
        task_id: str,
        progress: float,
        message: str = ""
    ) -> None:
        """更新任务进度"""
        with self._lock:
            if task_id in self._tasks:
                self._tasks[task_id].progress = progress
                if message:
                    self._tasks[task_id].message = message

    def _update_task(
        self,
        task_id: str,
        status: TaskStatus,
        progress: float,
        message: str,
        result: Optional[Dict] = None,
        error: Optional[str] = None
    ) -> None:
        """更新任务状态"""
        with self._lock:
            if task_id in self._tasks:
                task = self._tasks[task_id]
                task.status = status
                task.progress = progress
                task.message = message
                if result:
                    task.result = result
                if error:
                    task.error = error
                if status in (TaskStatus.COMPLETED, TaskStatus.FAILED):
                    task.completed_at = time.time()

    def cleanup_old_tasks(self, max_age: int = 3600) -> int:
        """
        清理旧任务

        Args:
            max_age: 最大存活时间（秒）

        Returns:
            清理的任务数量
        """
        now = time.time()
        to_remove = []

        with self._lock:
            for task_id, task in self._tasks.items():
                if task.completed_at and now - task.completed_at > max_age:
                    to_remove.append(task_id)

            for task_id in to_remove:
                del self._tasks[task_id]

        if to_remove:
            logger.info(f"[TaskQueue] Cleaned up {len(to_remove)} old tasks")

        return len(to_remove)

    def shutdown(self) -> None:
        """关闭任务队列"""
        self._executor.shutdown(wait=False)
        logger.info("[TaskQueue] Shutdown")


# 全局实例
_task_queue: Optional[TaskQueue] = None


def get_task_queue() -> TaskQueue:
    """获取任务队列实例"""
    global _task_queue
    if _task_queue is None:
        _task_queue = TaskQueue()
    return _task_queue
