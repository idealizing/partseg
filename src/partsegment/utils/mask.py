"""Mask 处理工具"""
from typing import List, Dict, Any, Tuple
import numpy as np


def calculate_iou(mask1: np.ndarray, mask2: np.ndarray) -> float:
    """
    计算两个 mask 的 IoU

    Args:
        mask1: 第一个 mask (H, W)
        mask2: 第二个 mask (H, W)

    Returns:
        IoU 值
    """
    intersection = np.logical_and(mask1, mask2).sum()
    union = np.logical_or(mask1, mask2).sum()

    if union == 0:
        return 0.0

    return float(intersection / union)


def mask_to_rle(mask: np.ndarray) -> Dict[str, Any]:
    """
    将 mask 转换为 RLE (Run-Length Encoding) 格式

    Args:
        mask: 二值 mask (H, W)

    Returns:
        RLE 编码字典
    """
    # 展平并转为 uint8
    pixels = mask.flatten().astype(np.uint8)

    # 计算游程
    runs = []
    prev = 0
    start = 0

    for i, p in enumerate(pixels):
        if p != prev:
            if prev == 1:
                runs.append([start, i - start])
            start = i
            prev = p

    if prev == 1:
        runs.append([start, len(pixels) - start])

    return {
        "shape": list(mask.shape),
        "runs": runs
    }


def rle_to_mask(rle: Dict[str, Any]) -> np.ndarray:
    """
    将 RLE 转换为 mask

    Args:
        rle: RLE 编码字典

    Returns:
        二值 mask
    """
    shape = tuple(rle["shape"])
    runs = rle["runs"]

    mask = np.zeros(shape[0] * shape[1], dtype=np.uint8)

    for start, length in runs:
        mask[start:start + length] = 1

    return mask.reshape(shape)


def refine_and_deduplicate_candidates(
    candidates: List[Dict[str, Any]],
    iou_threshold: float = 0.7
) -> List[Dict[str, Any]]:
    """
    去重和精炼候选结果

    Args:
        candidates: 候选结果列表
        iou_threshold: IoU 阈值

    Returns:
        去重后的结果列表
    """
    if not candidates:
        return []

    # 优先级排序: Root -> 非残差 -> 高分
    sorted_candidates = sorted(
        candidates,
        key=lambda x: (
            x.get("depth", 0) == 0,  # Root 优先
            not x.get("is_residual", False),  # 非残差优先
            x.get("score", 0)  # 高分优先
        ),
        reverse=True
    )

    kept = []

    for cand in sorted_candidates:
        mask = cand.get("mask")
        if mask is None:
            continue

        # 检查是否与已保留的重叠
        is_duplicate = False
        for kept_cand in kept:
            kept_mask = kept_cand.get("mask")
            if kept_mask is None:
                continue

            iou = calculate_iou(mask, kept_mask)

            # Root 级别特殊处理
            if cand.get("depth") == 0 and kept_cand.get("depth") == 0:
                if iou > 0.5:
                    is_duplicate = True
                    break
            elif iou > iou_threshold:
                is_duplicate = True
                break

        if not is_duplicate:
            kept.append(cand)

    # 按深度和名称排序
    kept.sort(key=lambda x: (x.get("depth", 0), x.get("name", "")))

    return kept


def merge_masks(masks: List[np.ndarray]) -> np.ndarray:
    """
    合并多个 mask

    Args:
        masks: mask 列表

    Returns:
        合并后的 mask
    """
    if not masks:
        return np.array([])

    result = masks[0].copy()
    for mask in masks[1:]:
        result = np.logical_or(result, mask)

    return result.astype(np.uint8)


def get_mask_bbox(mask: np.ndarray, padding: int = 0) -> Tuple[int, int, int, int]:
    """
    获取 mask 的边界框

    Args:
        mask: 二值 mask
        padding: 边界填充

    Returns:
        (x1, y1, x2, y2) 边界框坐标
    """
    y_indices, x_indices = np.where(mask > 0)

    if len(y_indices) == 0:
        return (0, 0, mask.shape[1], mask.shape[0])

    x1 = max(0, int(np.min(x_indices)) - padding)
    y1 = max(0, int(np.min(y_indices)) - padding)
    x2 = min(mask.shape[1], int(np.max(x_indices)) + padding)
    y2 = min(mask.shape[0], int(np.max(y_indices)) + padding)

    return (x1, y1, x2, y2)


def calculate_mask_area(mask: np.ndarray) -> int:
    """计算 mask 面积"""
    return int(np.sum(mask > 0))
