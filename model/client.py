"""Convert a dated sales panel and a current inventory snapshot to a dashboard CSV."""

import sys
from pathlib import Path

import numpy as np
import pandas as pd
from rates import project

KEY = ["store", "sku"]
STATE = KEY + ["dept", "stock", "due_w1", "due_w2", "reference"]


def check(ok, message):
    if not ok:
        raise ValueError(message)


def convert(folder):
    state = pd.read_csv(folder / "inventory.csv")
    hist = pd.read_csv(folder / "history.csv")
    check(
        list(state) == STATE and list(hist) == KEY + ["week", "sales", "available"],
        "Use the documented columns",
    )
    check(
        1 <= len(state) <= 5000 and not state.duplicated(KEY).any(),
        "Require 1–5000 unique store items",
    )
    for frame in [state, hist.drop(columns="week")]:
        for col in frame:
            limit = (
                999999999
                if col in KEY + ["dept"]
                else 1
                if col == "available"
                else 100000
            )
            check(
                frame[col].dtype.kind in "iuf"
                and (frame[col] % 1 == 0).all()
                and frame[col].between(0, limit).all(),
                "Invalid numeric column " + col,
            )
    hist.week = pd.to_datetime(hist.week, format="%Y-%m-%d", errors="raise")
    check(
        not hist.duplicated(KEY + ["week"]).any() and hist.week.notna().all(),
        "Invalid dates or duplicate observations",
    )
    keys = state.set_index(KEY).index
    units = hist.pivot(index=KEY, columns="week", values="sales")
    dates = units.columns
    check(
        len(dates) >= 104
        and dates.equals(pd.date_range(dates[0], periods=len(dates), freq="W-MON")),
        "Use at least 104 consecutive Mondays",
    )
    check(
        keys.sort_values().equals(units.index.sort_values())
        and not units.isna().any().any(),
        "Align history to inventory with complete weeks",
    )
    x = units.loc[keys].to_numpy(float)
    ok = (
        hist.pivot(index=KEY, columns="week", values="available")
        .loc[keys, dates]
        .to_numpy(bool)
    )
    check(x.sum() > 0 and ok.any(), "Require positive sales and availability")
    f = project(x, ok, np.unique(state.store, return_inverse=True)[1], dates)
    check(
        np.isfinite(f).all() and f.min() >= 0 and f.max() <= 100000,
        "Check forecast range",
    )

    def frame(matrix, name):
        return pd.DataFrame(
            matrix, columns=[name + str(i + 1) for i in range(matrix.shape[1])]
        )

    return pd.concat(
        [
            state,
            frame(f, "forecast_w"),
            frame(x[:, -52:].astype(int), "sales_"),
            frame(ok[:, -52:].astype(int), "available_"),
        ],
        axis=1,
    )


if __name__ == "__main__":
    result = convert(Path(sys.argv[1]))
    result.to_csv(sys.argv[2], index=False, float_format="%.4f", mode="x")
    print(f"Prepared {len(result)} lines for local review.")
