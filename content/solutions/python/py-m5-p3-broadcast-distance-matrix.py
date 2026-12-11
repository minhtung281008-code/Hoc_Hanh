import numpy as np


def pairwise_euclidean(points):
    pts = np.asarray(points, dtype=float)
    if pts.size == 0:
        return np.empty((0, 0), dtype=float)
    diff = pts[:, None, :] - pts[None, :, :]
    return np.sqrt(np.sum(diff ** 2, axis=-1))
