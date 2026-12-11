import numpy as np


def filter_iqr_inliers(arr):
    a = np.asarray(arr, dtype=float)
    valid = a[~np.isnan(a)]
    if valid.size == 0:
        return np.array([], dtype=float)
    q1, q3 = np.nanpercentile(valid, [25, 75])
    iqr = q3 - q1
    low = q1 - 1.5 * iqr
    high = q3 + 1.5 * iqr
    return valid[(valid >= low) & (valid <= high)].astype(float)
