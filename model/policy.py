"""Predefined forecast families and seller-level reconciliation."""

from itertools import product

import numpy as np
from forecast import H


def group(g, a):
    return np.bincount(g, weights=a)


def seasonal(x, g):
    # A recent level tempered by a longer median and a year-ago seasonal ratio.
    def means(k, lag=0):
        v = x[:, x.shape[1] - lag - k : x.shape[1] - lag]
        return group(g, v.mean(1))

    recent = means(3)
    level = 0.6 * recent + 0.4 * means(13)
    last = means(13, 39)
    base = 0.6 * means(3, 52) + 0.4 * means(13, 52)
    ratio = (last + 1) / (base + 1)
    common = last.sum() / max(base.sum(), 1)
    adj = np.clip(0.7 * ratio + 0.3 * common, 0.55, 1.65)
    totals = np.zeros((g.max() + 1, 26))
    np.add.at(totals, g, x[:, -26:])
    stable = np.median(totals, axis=1)
    anchor = 0.5 * stable + 0.5 * recent
    return {
        "season": level * (1 + 0.7 * (adj - 1)),
        "steady": anchor * (1 + 0.55 * (adj - 1)),
        "recent": recent,
        "median": stable,
    }


def levels(pred):
    expected = 0.5 * pred["Hurdle"] + 0.5 * pred["Poisson"]
    center = 0.5 * pred["CatBoost"] + 0.5 * pred["Quantile"]
    return {
        "Center": center,
        "Balanced": 0.65 * center + 0.35 * expected,
        "Expected": expected,
        "CatBoost": pred["CatBoost"],
    }


def adjust(q, goal, g, alpha):
    # A bounded rescaling prevents forcing volume onto nearly inactive groups.
    total = group(g, q)
    factors = np.clip(goal / np.maximum(total, 1e-8), 0.55, 1.8)
    return q * (1 + alpha * (factors[g] - 1))


def portfolio(x, pred, g):
    goals = seasonal(x, g)
    active = (x[:, -52:] > 0).sum(1)
    fallback = np.where(active == 0, 0, np.where(active <= 13, 0.35, 1))
    for k, v in pred.items():
        yield k, v
    yield "Last week", x[:, -1]
    yield "Mean 12", x[:, -12:].mean(1)
    yield "Mean 3", x[:, -3:].mean(1)
    for k, v in levels(pred).items():
        if k not in pred:
            yield k, v
        for sparse in [False, True]:
            q = v * fallback if sparse else v
            if sparse:
                yield k + " sparse", q
            for goal, alpha in product(goals, [0.5, 1.0]):
                name = f"{k} | {goal} | {alpha:g}" + (" | sparse" if sparse else "")
                yield name, adjust(q, goals[goal], g, alpha)


def surface(x, v):
    return np.repeat(v[:, None], H, axis=1)


def predict(x, pred, g, key):
    return surface(x, next(v for k, v in portfolio(x, pred, g) if k == key))
