import pandas as pd


def summarize_segments(df: pd.DataFrame) -> pd.DataFrame:
    cols = ["segment", "order_count", "total_revenue", "avg_revenue"]
    out = df.copy()
    out["status"] = out["status"].astype(str).str.strip().str.lower()
    out["revenue"] = pd.to_numeric(out["revenue"], errors="coerce")
    out = out[(out["status"] == "completed") & out["revenue"].notna()]
    if out.empty:
        return pd.DataFrame(columns=cols)
    res = (
        out.groupby("segment", as_index=False)
        .agg(
            order_count=("order_id", "count"),
            total_revenue=("revenue", "sum"),
            avg_revenue=("revenue", "mean"),
        )
    )
    res["total_revenue"] = res["total_revenue"].round(2)
    res["avg_revenue"] = res["avg_revenue"].round(2)
    return res[cols].reset_index(drop=True)
