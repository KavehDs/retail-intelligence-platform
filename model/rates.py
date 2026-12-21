"""Transfer the locked VN1 recipe, then adjust levels for weekly retail planning."""

import numpy as np
import pandas as pd
from learn import learn
from policy import predict


def project(x, ok, g, dates):
    offset = (dates[0] - pd.Timestamp("2020-07-06")).days // 7
    base = learn(x, np.full_like(x, np.nan), g, offset)
    ml = predict(x, base, g, "Center | season | 0.5")[:, 0]
    # Estimate recent sales rates from stocked weeks, with shrinkage for short histories.
    clean = np.where(ok, x, 0)

    def rate(n, prior):
        return (clean[:, -n:].sum(1) + 4 * prior) / (ok[:, -n:].sum(1) + 4)

    recent = rate(13, rate(52, x[:, -26:].mean(1)))
    weeks = dates.isocalendar().week.to_numpy(int)
    total = clean.sum(0) / ok.sum(0).clip(1)
    season = np.array(
        [
            total[weeks == w].mean() if (weeks == w).any() else np.nan
            for w in range(1, 54)
        ]
    )
    if not np.isfinite(season[52]):
        season[52] = season[51]
    season = season / max(np.nanmean(season[:52]), 1e-8)
    season = np.nan_to_num(season, nan=1.0)
    if season[weeks[-13:] - 1].mean() <= 0:
        season[:] = 1.0
    forecast = []
    for h in range(1, 4):
        week = (dates[-1] + pd.Timedelta(weeks=h)).isocalendar().week
        ratio = np.clip(season[week - 1] / season[weeks[-13:] - 1].mean(), 0.6, 1.6)
        forecast.append((0.45 * ml + 0.55 * recent) * ratio)
    return np.column_stack(forecast).round(4)
