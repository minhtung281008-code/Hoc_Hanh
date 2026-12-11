import numpy as np


def zscore_filter(values, threshold=2.0):
    arr = np.asarray(values, dtype=float)
    valid = arr[~np.isnan(arr)]
    if valid.size == 0:
        return np.array([], dtype=float)
    mean = float(np.mean(valid))
    std = float(np.std(valid))
    if std == 0.0:
        return valid.astype(float)
    z = np.abs((valid - mean) / std)
    return valid[z <= threshold].astype(float)
