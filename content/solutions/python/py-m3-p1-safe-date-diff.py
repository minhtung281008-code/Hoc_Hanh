from datetime import datetime


def _parse_strict_iso(text):
    if not isinstance(text, str):
        return None
    s = text.strip()
    if len(s) != 10:
        return None
    try:
        return datetime.strptime(s, "%Y-%m-%d").date()
    except ValueError:
        return None


def safe_date_diff(start_str, end_str):
    d1 = _parse_strict_iso(start_str)
    d2 = _parse_strict_iso(end_str)
    if d1 is None or d2 is None:
        return None
    return (d2 - d1).days
