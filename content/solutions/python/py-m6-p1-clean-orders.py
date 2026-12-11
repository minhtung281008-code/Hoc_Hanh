import pandas as pd


def clean_orders(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out = out.dropna(subset=["order_id", "customer", "amount", "status"])
    if out.empty:
        return pd.DataFrame(columns=["order_id", "customer", "amount"])

    out["order_id"] = out["order_id"].astype(str).str.strip()
    out["customer"] = out["customer"].astype(str).str.strip()
    out["status"] = out["status"].astype(str).str.strip().str.lower()
    out["amount"] = pd.to_numeric(out["amount"], errors="coerce")

    out = out[
        (out["order_id"] != "")
        & (out["customer"] != "")
        & (out["status"] == "completed")
        & out["amount"].notna()
        & (out["amount"] > 0)
    ].copy()

    if out.empty:
        return pd.DataFrame(columns=["order_id", "customer", "amount"])

    out["customer"] = out["customer"].str.title()
    out["amount"] = out["amount"].round(2).astype(float)
    out = out.drop_duplicates(subset=["order_id"], keep="first")
    return out[["order_id", "customer", "amount"]].reset_index(drop=True)
