"""
Basic segmentation example.

This example shows how to perform basic image segmentation
using PartSegment.
"""

from partsegment import SAM3Segmenter, VLMPlanner, Config
from partsegment.utils.image_utils import create_visualization, save_image
from PIL import Image


def main():
    # Configuration
    config = Config(
        sam3_checkpoint="path/to/sam3.pt",
        vlm_api_key="your_api_key",
        vlm_model="gpt-4o",
        max_depth=2
    )
    
    # Initialize models
    segmenter = SAM3Segmenter(config)
    planner = VLMPlanner(config)
    
    # Load image
    image = Image.open("examples/test_image.jpg")
    print(f"Image size: {image.size}")
    
    # Run segmentation
    print("Running segmentation...")
    results = segmenter.segment_hierarchical(image, planner)
    
    # Print results
    print(f"\nFound {len(results)} segments:")
    for result in results:
        print(f"  {result.label}")
        print(f"    Area: {result.area} pixels")
        print(f"    Score: {result.score:.2f}")
    
    # Create visualization
    masks = [r.mask for r in results]
    labels = [r.label for r in results]
    viz = create_visualization(image, masks, labels)
    
    # Save result
    save_image(viz, "output/segmentation_result.png")
    print("\nSaved visualization to output/segmentation_result.png")


if __name__ == "__main__":
    main()
