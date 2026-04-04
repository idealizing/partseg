"""图像处理工具"""
from typing import List, Dict, Any, Optional
from pathlib import Path
import numpy as np
from PIL import Image
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt


def load_image(image_path: str) -> Image.Image:
    """加载图像"""
    return Image.open(image_path).convert("RGB")


def save_result_visualization(
    original_image: Image.Image,
    results: List[Dict[str, Any]],
    output_path: str,
    title: str = "Segmentation Result",
    figsize: tuple = (16, 10)
) -> None:
    """
    保存分割结果可视化

    Args:
        original_image: 原始图像
        results: 分割结果列表，每个元素包含 name, mask, score 等
        output_path: 输出路径
        title: 图像标题
        figsize: 图像尺寸
    """
    if not results:
        # 无结果时只保存原图
        original_image.save(output_path)
        return

    # 创建画布
    fig, axes = plt.subplots(1, 2, figsize=figsize)

    # 原图
    axes[0].imshow(original_image)
    axes[0].set_title("Original Image", fontsize=14)
    axes[0].axis("off")

    # 分割结果
    axes[1].imshow(original_image)
    axes[1].set_title(f"{title} ({len(results)} parts)", fontsize=14)

    # 生成颜色
    colors = plt.cm.tab20(np.linspace(0, 1, max(len(results), 1)))

    for idx, result in enumerate(results):
        mask = result.get("mask")
        if mask is None:
            continue

        if isinstance(mask, np.ndarray):
            mask_data = mask
        else:
            continue

        color = colors[idx % len(colors)]

        # 叠加 mask
        mask_rgba = np.zeros((*mask_data.shape, 4))
        mask_rgba[mask_data > 0] = [*color[:3], 0.4]
        axes[1].imshow(mask_rgba)

        # 添加标签
        y_indices, x_indices = np.where(mask_data > 0)
        if len(y_indices) > 0:
            center_x = int(np.mean(x_indices))
            center_y = int(np.mean(y_indices))
            label = f"{result['name']} ({result.get('score', 0):.2f})"
            axes[1].text(
                center_x, center_y, label,
                fontsize=8, color="white",
                ha="center", va="center",
                bbox=dict(boxstyle="round,pad=0.2", facecolor=color, alpha=0.7)
            )

    axes[1].axis("off")

    # 添加图例
    if results:
        legend_items = [
            f"{r['name']}: score={r.get('score', 0):.2f}"
            for r in results[:15]
        ]
        legend_text = "\n".join(legend_items)
        fig.text(
            0.02, 0.02, legend_text, fontsize=9,
            verticalalignment="bottom",
            fontfamily="monospace",
            bbox=dict(boxstyle="round", facecolor="white", alpha=0.8)
        )

    plt.tight_layout()

    # 保存
    plt.savefig(output_path, dpi=150, bbox_inches="tight")
    plt.close(fig)


def create_comparison_image(
    original_image: Image.Image,
    mask: np.ndarray,
    output_path: str,
    alpha: float = 0.5
) -> None:
    """创建对比图像"""
    fig, ax = plt.subplots(1, 1, figsize=(10, 8))

    ax.imshow(original_image)

    # 叠加 mask
    mask_rgba = np.zeros((*mask.shape, 4))
    mask_rgba[mask > 0] = [1, 0, 0, alpha]
    ax.imshow(mask_rgba)

    ax.set_title("Segmentation Overlay")
    ax.axis("off")

    plt.savefig(output_path, dpi=150, bbox_inches="tight")
    plt.close(fig)
