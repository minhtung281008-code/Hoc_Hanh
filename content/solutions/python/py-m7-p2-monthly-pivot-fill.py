import pandas as pd


def monthly_category_pivot(df: pd.DataFrame) -> pd.DataFrame:
    if df.empty:
        return pd.DataFrame(columns=["month"])
    out = df.copy()
    out["amount"] = pd.to_numeric(out["amount"], errors="coerce").fillna(0.0).astype(float)
    piv = pd.pivot_table(
        out,
        index="month",
        columns="category",
        values="amount",
        aggfunc="sum",
        fill_value=0.0,
    )
    piv = piv.sort_index(axis=0).sort_index(axis=1).reset_index()
    piv.columns.name = None
    return piv
