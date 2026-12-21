"""Integration test against the public Week 0 snapshot."""

import json
import sys
import tempfile
from pathlib import Path

import numpy as np
import pandas as pd
from client import convert

source = Path(sys.argv[1]) / "Data"
demo = pd.DataFrame(
    json.loads((Path(__file__).resolve().parents[1] / "demo.json").read_text())
)
keys = ["store", "sku"]


def long(path, field):
    df = pd.read_csv(path).rename(columns={"Store": "store", "Product": "sku"})
    return df.melt(keys, var_name="week", value_name=field)


with tempfile.TemporaryDirectory() as name:
    folder = Path(name)
    demo[["store", "sku", "dept", "stock", "a", "b", "ref"]].rename(
        columns={"a": "due_w1", "b": "due_w2", "ref": "reference"}
    ).to_csv(folder / "inventory.csv", index=False)
    sales = long(next(source.glob("Week 0*Sales.csv")), "sales")
    flags = long(source / "Week 0 - In Stock.csv", "available")
    flags.available = flags.available.astype(int)
    hist = sales.merge(flags, on=keys + ["week"], validate="one_to_one")
    hist.to_csv(folder / "history.csv", index=False)
    result = convert(folder)
    assert result.shape == (599, 114)
    np.testing.assert_array_equal(result.values[:, 7:10], np.stack(demo.f))
    np.testing.assert_array_equal(result.values[:, 10:62], np.stack(demo.h))
    np.testing.assert_array_equal(result.values[:, 62:], np.stack(demo["flags"]))
    hist.iloc[:-1].to_csv(folder / "history.csv", index=False)
    try:
        convert(folder)
    except ValueError as exc:
        assert "complete weeks" in str(exc)
    else:
        raise AssertionError("Missing week went undetected")
    print("All 599 client forecasts matched. Incomplete history rejected.")
