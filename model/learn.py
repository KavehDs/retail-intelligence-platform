"""Predict weekly sales levels. Only arrays sliced at the forecast origin enter this module."""

import numpy as np
from catboost import CatBoostRegressor
from forecast import H, tsb
from lightgbm import LGBMRegressor


def pool(g, v):
    return np.bincount(g, weights=v)[g]


def sba(x, alpha=0.18):
    """Syntetos-Boylan approximation with zero forecast before first sale."""
    qty, interval, last = np.zeros((3, len(x)))
    for t, v in enumerate(x.T, 1):
        gap = t - last
        pos = v > 0
        qty = np.where(pos, np.where(last > 0, qty + alpha * (v - qty), v), qty)
        interval = np.where(
            pos, np.where(last > 0, interval + alpha * (gap - interval), gap), interval
        )
        last = np.where(pos, t, last)
    return (1 - alpha / 2) * qty / np.maximum(interval, 1)


def features(x, p, g, phase):
    n, t = x.shape
    scale = (
        1
        + 0.5 * x[:, -4:].mean(1)
        + 0.3 * x[:, -13:].mean(1)
        + 0.2 * x[:, -26:].mean(1)
    )
    sales = x > 0
    age = np.where(sales.any(1), t - sales.argmax(1), 0)
    gap = np.where(sales.any(1), sales[:, ::-1].argmax(1), t)
    a = [
        np.log(scale),
        age,
        gap,
        sales.mean(1),
        np.full(n, np.sin(phase)),
        np.full(n, np.cos(phase)),
    ]
    for w in [1, 2, 3, 4, 6, 8, 13, 26, 52]:
        z = x[:, -w:]
        a.append(z.mean(1) / scale)
        if w >= 4:
            count = (z > 0).sum(1)
            a.extend(
                [
                    count / w,
                    z.std(1) / scale,
                    z.max(1) / scale,
                    z.sum(1) / np.maximum(1, count) / scale,
                    np.median(z, axis=1) / scale,
                ]
            )
    for z in [x[:, -52:-39], x[:, -26:-6], x[:, -8:-2]]:
        a.extend([z.mean(1) / scale, (z > 0).mean(1)])
    a.extend([tsb(x) / scale, sba(x) / scale])
    year = x[:, -52:-39].mean(1)

    def price(w):
        z = p[:, -w:]
        return np.nansum(z, axis=1) / np.maximum(1, np.isfinite(z).sum(1))

    a.extend(
        [
            price(4) / (price(26) + 0.01),
            price(13) / (price(52) + 0.01),
            np.log1p(price(13)),
        ]
    )
    long = pool(g, x[:, -26:].mean(1)) + 1
    for v in [year, x[:, -2:].mean(1), x[:, -4:].mean(1), x[:, -13:].mean(1)]:
        a.append(pool(g, v) / long)
    a.extend([np.log1p(long), pool(g, sales[:, -4:].mean(1)) / pool(g, np.ones(n))])
    return np.column_stack(a).astype("float32"), scale


def learn(x, p, g, offset=0):
    """Use one row per item per origin, 13 realized weeks per label."""
    t = x.shape[1]
    mem = {}

    def point(u):
        if u not in mem:
            mem[u] = features(x[:, :u], p[:, :u], g, (u + offset) * 2 * np.pi / 52.18)
        return mem[u]

    xs, ys, sc = [], [], []
    for u in range(t - H, 51, -5):
        a, b = point(u)
        xs.append(a)
        sc.append(b)
        ys.append(x[:, u : u + H])
    train = np.vstack(xs)
    scale = np.concatenate(sc)
    y = np.vstack(ys)
    query, level = point(t)
    weight = scale**0.65
    cfg = {
        "learning_rate": 0.065,
        "n_estimators": 105,
        "num_leaves": 18,
        "reg_lambda": 4,
        "min_child_samples": 80,
        "random_state": 2026,
        "deterministic": True,
        "force_col_wise": True,
        "verbosity": -1,
        "n_jobs": 3,
    }

    def fit(label, loss, mask=None, **args):
        model = LGBMRegressor(**cfg, objective=loss, **args)
        if mask is None:
            mask = np.ones(len(y), bool)
        model.fit(train[mask], label[mask], sample_weight=weight[mask])
        return model.booster_.predict(query, num_threads=3).clip(0)

    rate = (y > 0).mean(1)
    mu = y.mean(1) / scale
    prob = fit(rate, "cross_entropy").clip(0, 1)
    size = fit(mu / np.maximum(rate, 1 / H), "poisson", rate > 0)
    hurdle = level * prob * size
    poisson = level * fit(mu, "poisson")
    # Center of weekly distribution, with limited influence from high sales spikes.
    central = np.sort(y, axis=1)[:, 2:11].mean(1) / scale
    cat = CatBoostRegressor(
        loss_function="MAE",
        iterations=155,
        depth=6,
        learning_rate=0.085,
        random_seed=2026,
        thread_count=3,
        allow_writing_files=False,
        verbose=False,
    )
    cat.fit(train, central, sample_weight=weight)
    median = level * cat.predict(query, thread_count=3).clip(0)
    upper = level * fit(central, "quantile", alpha=0.65)
    return {
        "CatBoost": median,
        "Quantile": upper,
        "Hurdle": hurdle,
        "Poisson": poisson,
        "SBA": sba(x),
        "TSB": tsb(x),
    }
