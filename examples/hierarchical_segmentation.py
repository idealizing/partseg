"""
Hierarchical segmentation example.

This example demonstrates hierarchical (multi-level) segmentation
where objects are decomposed into parts and sub-parts.
"""

from partsegment import SAM3Segmenter, VLMPlanner, Config
from partsegment.utils.image_utils import create_visualization, save_image
from PIL import Image


def main():
    # Configure with deeper hierarchy
    config = Config(
        sam3_checkpoint="path/to/sam3.pt",
        vlm_api_key="your_api_key",
        max_depth=3,  # More levels
        min_area_ratio=0.005,  # Smaller parts
        iou_threshold=0.6  # More overlap allowed
    )
    
    # Initialize
    segmenter = SAM3Segmenter(config)
    planner = VLMPlanner(config)
    
    # Load image
    image = Image.open("examples/test_image.jpg")
    
    # Run hierarchical segmentation
    print("Running hierarchical segmentation...")
    results = segmenter.segment_hierarchical(image, planner, max_depth=3)
    
    # Organize by depth
    by_depth = {}
    for result in results:
        depth = result.label.count('/')
        if depth not in by_depth:
            by_depth[depth] = []
        by_depth[depth].append(result)
    
    # Print hierarchy
    print("\nHierarchical structure:")
    for depth in sorted(by_depth.keys()):
        print(f"\nDepth {depth}:")
        for result in by_depth[depth]:
            indent = "  " * depth
            print(f"{indent}- {result.label} (area: {result.area})")
    
    # Create visualizations for each level
    for depth in sorted(by_depth.keys()):
        masks = [r.mask for r in by_depth[depth]]
        labels = [r.label for r in by_depth[depth]]
        viz = create_visualization(image, masks, labels)
        save_image(viz, f"output/depth_{depth}.png")
        print(f"\nSaved depth {depth} visualization to output/depth_{depth}.png")


if __name__ == "__main__":
    main()
