"""
Image utility functions.
"""

from pathlib import Path
from typing import List, Optional, Tuple, Union

import numpy as np
from PIL import Image


def load_image(path: Union[str, Path]) -> Image.Image:
    """Load image from file.
    
    Args:
        path: Path to image file.
        
    Returns:
        PIL Image.
    """
    return Image.open(path).convert("RGB")


def save_image(
    image: Image.Image,
    path: Union[str, Path],
    quality: int = 95
) -> None:
    """Save image to file.
    
    Args:
        image: PIL Image.
        path: Output path.
        quality: JPEG quality (1-100).
    """
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    
    if path.suffix.lower() in (".jpg", ".jpeg"):
        image.save(path, quality=quality)
    else:
        image.save(path)


def resize_image(
    image: Image.Image,
    max_size: int = 1024,
    keep_aspect: bool = True
) -> Image.Image:
    """Resize image to maximum size.
    
    Args:
        image: PIL Image.
        max_size: Maximum dimension size.
        keep_aspect: Keep aspect ratio.
        
    Returns:
        Resized image.
    """
    width, height = image.size
    
    if max(width, height) <= max_size:
        return image
    
    if keep_aspect:
        if width > height:
            new_width = max_size
            new_height = int(height * max_size / width)
        else:
            new_height = max_size
            new_width = int(width * max_size / height)
    else:
        new_width = new_height = max_size
    
    return image.resize((new_width, new_height), Image.Resampling.LANCZOS)


def mask_to_image(mask: np.ndarray) -> Image.Image:
    """Convert binary mask to PIL Image.
    
    Args:
        mask: Binary mask array.
        
    Returns:
        PIL Image.
    """
    return Image.fromarray((mask * 255).astype(np.uint8))


def overlay_mask(
    image: Image.Image,
    mask: np.ndarray,
    color: Tuple[int, int, int] = (255, 0, 0),
    alpha: float = 0.5
) -> Image.Image:
    """Overlay mask on image.
    
    Args:
        image: PIL Image.
        mask: Binary mask array.
        color: RGB color for overlay.
        alpha: Overlay transparency.
        
    Returns:
        Image with overlay.
    """
    # Convert to RGBA
    image = image.convert("RGBA")
    
    # Create overlay
    overlay = Image.new("RGBA", image.size, (0, 0, 0, 0))
    overlay_array = np.array(overlay)
    
    # Apply color to masked areas
    overlay_array[mask > 0] = (*color, int(255 * alpha))
    
    # Composite
    overlay = Image.fromarray(overlay_array)
    return Image.alpha_composite(image, overlay)


def create_visualization(
    image: Image.Image,
    masks: List[np.ndarray],
    labels: Optional[List[str]] = None,
    scores: Optional[List[float]] = None
) -> Image.Image:
    """Create visualization with all masks.
    
    Args:
        image: Original image.
        masks: List of masks.
        labels: Optional labels for each mask.
        scores: Optional scores for each mask.
        
    Returns:
        Visualization image.
    """
    # Generate colors
    colors = generate_colors(len(masks))
    
    result = image.convert("RGBA")
    
    for i, (mask, color) in enumerate(zip(masks, colors)):
        result = overlay_mask(result, mask, color, alpha=0.4)
    
    return result.convert("RGB")


def generate_colors(n: int) -> List[Tuple[int, int, int]]:
    """Generate n distinct colors.
    
    Args:
        n: Number of colors.
        
    Returns:
        List of RGB tuples.
    """
    colors = []
    for i in range(n):
        hue = i / n
        # Convert HSV to RGB (simplified)
        r = int(255 * (1 + np.cos(2 * np.pi * hue)) / 2)
        g = int(255 * (1 + np.cos(2 * np.pi * (hue + 1/3))) / 2)
        b = int(255 * (1 + np.cos(2 * np.pi * (hue + 2/3))) / 2)
        colors.append((r, g, b))
    return colors
