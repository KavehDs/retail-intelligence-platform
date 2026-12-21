"""Generate weekly demand inputs without exposing future flags or sales to training."""

import json
import sys
from pathlib import Path

import numpy as np
import pandas as pd
from rates import project

root = Path(__file__).resolve().parents[1]
src = Path(sys.argv[1])
data = src / "Data"


def read(folder, pattern):
    table = pd.read_csv(next(folder.glob(pattern)), index_col=["Store", "Product"])
    assert table.index.is_unique and len(table) == 599
    return table


initial = read(data, "*Initial State.csv")
keys = initial.index
flags = read(data, "*In Stock.csv").loc[keys]
master = read(data, "*Master.csv").loc[keys]
g = np.unique(keys.get_level_values(0), return_inverse=True)[1]
rounds = []
for k in range(6):
    sales = read(data, f"Week {k} - *Sales.csv").loc[keys]
    dates = pd.to_datetime(sales.columns)
    assert dates.equals(pd.date_range("2021-04-12", periods=157 + k, freq="W-MON"))
    x = sales.to_numpy(float)
    assert np.isfinite(x).all() and (x >= 0).all()
    ok = flags[sales.columns].to_numpy(bool)
    forecast = project(x, ok, g, dates)
    bench = read(
        src / "Benchmark" / "Orders - vn2_benchmark", f"Week {k + 1} - *.csv"
    ).loc[keys]
    rows = []
    for i, (store, product) in enumerate(keys):
        state = initial.iloc[i]
        rows.append(
            {
                "store": int(store),
                "sku": int(product),
                "dept": int(master.Department.iloc[i]),
                "stock": int(state["End Inventory"]),
                "a": int(state["In Transit W+1"]),
                "b": int(state["In Transit W+2"]),
                "ref": int(bench.iloc[i, 0]),
                "f": forecast[i].tolist(),
                "h": x[i, -52:].astype(int).tolist(),
                "flags": ok[i, -52:].astype(int).tolist(),
            }
        )
    rounds.append(rows)
    print("Forecast", k + 1, flush=True)


def write(name, obj):
    (root / name).write_text(json.dumps(obj, separators=(",", ":"), allow_nan=False))


write("demo.json", rounds[0])
truth = read(data, "Week 8 - *Sales.csv").loc[keys].iloc[:, -8:].to_numpy(int)
write("results/rounds.json", {"rounds": rounds, "demand": truth.T.tolist()})
