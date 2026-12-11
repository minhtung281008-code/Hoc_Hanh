def aggregate_metrics(*values, **options):
    valid = [float(v) for v in values if v is not None]
    if not valid:
        return None
    mode = options.get("mode", "mean")
    if mode == "mean":
        res = sum(valid) / len(valid)
    elif mode == "sum":
        res = sum(valid)
    elif mode == "min":
        res = min(valid)
    elif mode == "max":
        res = max(valid)
    else:
        raise ValueError(f"Unsupported mode: {mode}")
    digits = options.get("round_digits", None)
    if digits is not None:
        res = round(res, int(digits))
    return res
