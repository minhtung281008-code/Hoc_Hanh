import pandas as pd


def filter_anomaly_txns(df: pd.DataFrame) -> pd.DataFrame:
    out = df.copy()
    out["channel"] = out["channel"].astype(str).str.strip().str.lower()
    out["amount"] = pd.to_numeric(out["amount"], errors="coerce")
    out = out.dropna(subset=["amount"])
    flagged = out["is_flagged"].astype(str).str.strip().str.lower().isin(["true", "1"])
    mask = (
        ((out["amount"] >= 1000) & out["channel"].isin(["web", "mobile"]))
        | (flagged & (out["amount"] > 0))
    )
    return out.loc[mask, ["txn_id", "channel", "amount"]].reset_index(drop=True)
