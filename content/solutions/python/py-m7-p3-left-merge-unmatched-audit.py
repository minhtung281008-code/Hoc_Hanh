import pandas as pd


def audit_unmatched_orders(orders_df: pd.DataFrame, customers_df: pd.DataFrame) -> pd.DataFrame:
    cols = ["order_id", "customer_id", "customer_name", "amount", "is_matched"]
    if orders_df.empty:
        return pd.DataFrame(columns=cols)
    dedup_cust = customers_df[["customer_id", "customer_name"]].drop_duplicates(
        subset=["customer_id"], keep="first"
    )
    merged = pd.merge(orders_df, dedup_cust, on="customer_id", how="left")
    merged["amount"] = pd.to_numeric(merged["amount"], errors="coerce")
    merged["is_matched"] = merged["customer_name"].notna()
    merged["customer_name"] = merged["customer_name"].fillna("UNKNOWN")
    return merged[cols].reset_index(drop=True)
