import pandas as pd


def impute_category_median(df: pd.DataFrame) -> pd.DataFrame:
    out = df[["id", "category", "price"]].copy()
    out["price"] = pd.to_numeric(out["price"], errors="coerce")
    medians = out.groupby("category")["price"].transform("median")
    out["price"] = out["price"].fillna(medians)
    return out.reset_index(drop=True)
