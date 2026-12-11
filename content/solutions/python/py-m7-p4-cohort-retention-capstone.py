import pandas as pd


def compute_cohort_retention(users_path: str, orders_path: str) -> pd.DataFrame:
    cols = ["cohort_month", "month_offset", "active_users", "cohort_size", "retention_rate"]
    users = pd.read_csv(users_path)
    orders = pd.read_csv(orders_path)
    if users.empty or orders.empty:
        return pd.DataFrame(columns=cols)

    users = users.drop_duplicates(subset=["user_id"], keep="first").copy()
    users["signup_dt"] = pd.to_datetime(users["signup_date"], errors="coerce")
    users = users.dropna(subset=["signup_dt"])
    users["cohort_month"] = users["signup_dt"].dt.strftime("%Y-%m")
    cohort_sizes = (
        users.groupby("cohort_month")["user_id"]
        .nunique()
        .rename("cohort_size")
        .reset_index()
    )

    orders = orders.copy()
    orders["status"] = orders["status"].astype(str).str.strip().str.lower()
    orders["order_dt"] = pd.to_datetime(orders["order_date"], errors="coerce")
    orders = orders[(orders["status"] == "completed") & orders["order_dt"].notna()]
    if orders.empty:
        return pd.DataFrame(columns=cols)

    merged = pd.merge(
        orders[["user_id", "order_dt"]],
        users[["user_id", "signup_dt", "cohort_month"]],
        on="user_id",
        how="inner",
    )
    if merged.empty:
        return pd.DataFrame(columns=cols)

    merged["month_offset"] = (
        (merged["order_dt"].dt.year - merged["signup_dt"].dt.year) * 12
        + (merged["order_dt"].dt.month - merged["signup_dt"].dt.month)
    )
    merged = merged[merged["month_offset"] >= 0]
    if merged.empty:
        return pd.DataFrame(columns=cols)

    agg = (
        merged.groupby(["cohort_month", "month_offset"], as_index=False)["user_id"]
        .nunique()
        .rename(columns={"user_id": "active_users"})
    )
    res = pd.merge(agg, cohort_sizes, on="cohort_month", how="left")
    res["retention_rate"] = (res["active_users"] / res["cohort_size"]).round(4)
    res = res.sort_values(by=["cohort_month", "month_offset"], ascending=[True, True])
    return res[cols].reset_index(drop=True)
