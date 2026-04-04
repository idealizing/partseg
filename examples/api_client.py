"""
API server example.

This example shows how to use the PartSegment REST API
from a client application.
"""

import requests
import time
from pathlib import Path


class PartSegmentClient:
    """Client for PartSegment API."""
    
    def __init__(self, base_url="http://localhost:8000"):
        self.base_url = base_url
    
    def upload(self, image_path: str) -> str:
        """Upload an image and return file ID."""
        with open(image_path, "rb") as f:
            response = requests.post(
                f"{self.base_url}/api/v1/upload",
                files={"file": f}
            )
        response.raise_for_status()
        return response.json()["file_id"]
    
    def segment(self, file_id: str, max_depth: int = 2) -> str:
        """Start segmentation and return task ID."""
        response = requests.post(
            f"{self.base_url}/api/v1/segment",
            params={"file_id": file_id, "max_depth": max_depth}
        )
        response.raise_for_status()
        return response.json()["task_id"]
    
    def get_status(self, task_id: str) -> dict:
        """Get task status."""
        response = requests.get(
            f"{self.base_url}/api/v1/tasks/{task_id}"
        )
        response.raise_for_status()
        return response.json()
    
    def get_result(self, task_id: str) -> dict:
        """Get task result."""
        response = requests.get(
            f"{self.base_url}/api/v1/tasks/{task_id}/result"
        )
        response.raise_for_status()
        return response.json()
    
    def wait_for_completion(
        self,
        task_id: str,
        timeout: int = 300,
        poll_interval: int = 2
    ) -> dict:
        """Wait for task completion and return result."""
        start_time = time.time()
        
        while True:
            status = self.get_status(task_id)
            
            if status["status"] == "completed":
                return self.get_result(task_id)
            elif status["status"] == "failed":
                raise Exception(f"Task failed: {status.get('error')}")
            
            if time.time() - start_time > timeout:
                raise TimeoutError(f"Task {task_id} timed out")
            
            time.sleep(poll_interval)


def main():
    # Create client
    client = PartSegmentClient()
    
    # Upload image
    print("Uploading image...")
    file_id = client.upload("examples/test_image.jpg")
    print(f"File ID: {file_id}")
    
    # Start segmentation
    print("\nStarting segmentation...")
    task_id = client.segment(file_id, max_depth=2)
    print(f"Task ID: {task_id}")
    
    # Wait for completion
    print("\nWaiting for completion...")
    result = client.wait_for_completion(task_id)
    
    # Print results
    print(f"\nFound {result['total_parts']} parts:")
    for part in result["parts"]:
        print(f"  - {part['label']}: score={part['score']:.2f}, area={part['area']}")


if __name__ == "__main__":
    main()
