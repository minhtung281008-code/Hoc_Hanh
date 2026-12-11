import csv
import io
import json


def convert_json_to_csv(json_path: str) -> str:
    with open(json_path, "r", encoding="utf-8") as f:
        rows = json.load(f)
    if not rows:
        return ""
    fieldnames = sorted({k for row in rows for k in row.keys()})
    buf = io.StringIO()
    writer = csv.DictWriter(
        buf,
        fieldnames=fieldnames,
        restval="",
        lineterminator="\n",
    )
    writer.writeheader()
    for row in rows:
        cleaned = {k: ("" if v is None else v) for k, v in row.items()}
        writer.writerow(cleaned)
    return buf.getvalue()
