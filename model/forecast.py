import numpy as np

H = 13


def tsb(x, a=0.14):
    """Update occurrence weekly and conditional size on positive weeks."""
    p = (x[:, :8] > 0).mean(1)
    z = x[:, :8].sum(1) / np.maximum(1, (x[:, :8] > 0).sum(1))
    for v in x[:, 8:].T:
        z = np.where(v > 0, np.where(z > 0, (1 - a) * z + a * v, v), z)
        p = (1 - a) * p + a * (v > 0)
    return p * z
