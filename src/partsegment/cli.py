"""
Command-line interface for PartSegment.
"""

import argparse
import sys
from pathlib import Path
from typing import Optional

from PIL import Image

from partsegment import __version__, SAM3Segmenter, VLMPlanner, Config
from partsegment.core.logging import setup_logging, logger


def main():
    """Main CLI entry point."""
    parser = argparse.ArgumentParser(
        prog="partsegment",
        description="PartSegment - Automated part segmentation toolkit"
    )
    parser.add_argument(
        "--version", "-v",
        action="version",
        version=f"%(prog)s {__version__}"
    )
    
    subparsers = parser.add_subparsers(dest="command", help="Commands")
    
    # Segment command
    segment_parser = subparsers.add_parser(
        "segment",
        help="Segment an image"
    )
    segment_parser.add_argument(
        "image",
        type=str,
        help="Path to input image"
    )
    segment_parser.add_argument(
        "--output", "-o",
        type=str,
        default="output/",
        help="Output directory"
    )
    segment_parser.add_argument(
        "--max-depth",
        type=int,
        default=2,
        help="Maximum recursion depth"
    )
    segment_parser.add_argument(
        "--config",
        type=str,
        help="Path to config file"
    )
    
    # Server command
    server_parser = subparsers.add_parser(
        "server",
        help="Start API server"
    )
    server_parser.add_argument(
        "--host",
        type=str,
        default="0.0.0.0",
        help="Server host"
    )
    server_parser.add_argument(
        "--port",
        type=int,
        default=8000,
        help="Server port"
    )
    server_parser.add_argument(
        "--config",
        type=str,
        help="Path to config file"
    )
    
    args = parser.parse_args()
    
    if args.command is None:
        parser.print_help()
        sys.exit(1)
    
    # Setup logging
    setup_logging()
    
    if args.command == "segment":
        run_segment(args)
    elif args.command == "server":
        run_server(args)


def run_segment(args):
    """Run segmentation command."""
    # Load config
    config = Config()
    if args.config:
        # TODO: Load config from file
        pass
    
    # Load image
    image_path = Path(args.image)
    if not image_path.exists():
        logger.error(f"Image not found: {image_path}")
        sys.exit(1)
    
    logger.info(f"Loading image: {image_path}")
    image = Image.open(image_path).convert("RGB")
    
    # Initialize models
    logger.info("Initializing models...")
    segmenter = SAM3Segmenter(config)
    planner = VLMPlanner(config)
    
    # Run segmentation
    logger.info(f"Running segmentation (max_depth={args.max_depth})...")
    results = segmenter.segment_hierarchical(
        image, planner, max_depth=args.max_depth
    )
    
    # Save results
    output_dir = Path(args.output)
    output_dir.mkdir(parents=True, exist_ok=True)
    
    logger.info(f"Found {len(results)} segments")
    for i, result in enumerate(results):
        logger.info(f"  {result.label}: score={result.score:.2f}, area={result.area}")
    
    # Create visualization
    from partsegment.utils.image_utils import create_visualization, save_image
    
    masks = [r.mask for r in results]
    labels = [r.label for r in results]
    scores = [r.score for r in results]
    
    viz = create_visualization(image, masks, labels, scores)
    output_path = output_dir / f"{image_path.stem}_segmented.png"
    save_image(viz, output_path)
    
    logger.info(f"Saved visualization to: {output_path}")


def run_server(args):
    """Run API server."""
    import uvicorn
    from partsegment.server import create_app
    
    app = create_app()
    
    logger.info(f"Starting server on {args.host}:{args.port}")
    uvicorn.run(app, host=args.host, port=args.port)


if __name__ == "__main__":
    main()
