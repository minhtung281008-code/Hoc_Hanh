def filter_valid_records(records, min_score):
    return [
        rec["name"].strip().upper()
        for rec in records
        if rec.get("active") is True
        and rec.get("score") is not None
        and rec["score"] >= min_score
        and isinstance(rec.get("name"), str)
        and rec["name"].strip() != ""
    ]
