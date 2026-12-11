import numpy as np


def feature_corr_summary(X, y):
    arr_x = np.asarray(X, dtype=float)
    arr_y = np.asarray(y, dtype=float)
    if arr_x.ndim == 1:
        arr_x = arr_x[:, None]
    n_cols = arr_x.shape[1]
    means = []
    stds = []
    corrs = []
    for j in range(n_cols):
        col = arr_x[:, j]
        finite_col = col[~np.isnan(col)]
        if finite_col.size == 0:
            means.append(None)
            stds.append(None)
            corrs.append(None)
            continue
        means.append(float(np.mean(finite_col)))
        stds.append(float(np.std(finite_col, ddof=0)))
        mask = ~np.isnan(col) & ~np.isnan(arr_y)
        if np.sum(mask) < 2:
            corrs.append(None)
            continue
        xv = col[mask]
        yv = arr_y[mask]
        sx = float(np.std(xv, ddof=0))
        sy = float(np.std(yv, ddof=0))
        if sx == 0.0 or sy == 0.0:
            corrs.append(None)
        else:
            cov = float(np.mean((xv - np.mean(xv)) * (yv - np.mean(yv))))
            corrs.append(cov / (sx * sy))
    return {"means": means, "stds": stds, "corrs": corrs}
