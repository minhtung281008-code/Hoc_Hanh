import pandas as pd


def dedup_latest_event(df: pd.DataFrame) -> pd.DataFrame:
    out = df[["user_id", "event_time", "status"]].copy()
    out["_ts"] = pd.to_datetime(out["event_time"], errors="coerce")
    out = out.dropna(subset=["_ts"])
    if out.empty:
        return pd.DataFrame(columns=["user_id", "event_time", "status"])
    out["_orig_idx"] = range(len(out))
    out = out.sort_values(by=["user_id", "_ts", "_orig_idx"], ascending=[True, True, True])
    out = out.drop_duplicates(subset=["user_id"], keep="last")
    out["event_time"] = out["_ts"].dt.strftime("%Y-%m-%d %H:%M:%S")
    out = out.sort_values(by="user_id", ascending=True)
    return out[["user_id", "event_time", "status"]].reset_index(drop=True)
