# Retail Intelligence | Weekly inventory planning

**[Launch interactive demo ↗](https://kavehds.github.io/retail-intelligence-platform/)** &nbsp; · &nbsp; [Planner guide](docs/PILOT.md) &nbsp; · &nbsp; [Simulation results](results/audit.json)

By **Kaveh Kazemi** · Python · CatBoost · LightGBM · JavaScript

How much inventory should a store order today if the next delivery is two weeks away? This application estimates when a shortage could occur, recommends integer order quantities and shows what those choices cost under a shared unit limit.

Try **Scenario lab** with a 900-unit order cap, then open **Order queue** and filter for **Capacity cuts**. **Replay audit** shows how a simulated 8.20% cost reduction came with a 0.72 percentage point decline in fill rate.

**[Download the standalone dashboard](https://raw.githubusercontent.com/KavehDs/retail-intelligence-platform/main/Retail%20Intelligence.html)** and open it locally in a modern browser. It works without a server or Python. Read the [pilot guide](docs/PILOT.md) for a three-minute walkthrough, the client data contract and deployment checks.

![Inventory overview](docs/overview.png)

## Historical evidence

I replayed six weekly orders using the VN2 simulator on 599 store–product pairs across 67 stores. The reference was the published seasonal four-week coverage policy. Both policies started with identical inventory and inbound orders.

| Six scored weeks | Official reference | Proposed policy | Change |
|---|---:|---:|---:|
| Holding cost | €3,256.00 | €2,824.60 | −€431.40 |
| Shortage cost | €1,078.00 | €1,154.00 | +€76.00 |
| Total cost | €4,334.00 | €3,978.60 | **−8.20%** |
| Unit fill rate | 89.75% | 89.03% | −0.72 pp |

The lower-cost policy missed 76 additional units. A retailer with a strict service floor should evaluate a more protective policy before deployment. Observed sales stand in for demand and both cost rates come from the challenge. These results describe a retrospective simulation. Actual business savings remain unmeasured.

[Weekly audit](results/audit.json) · [Six order files](results/orders) · [Scenario screen](docs/scenarios.png) · [Replay screen](docs/replay.png) · [Mobile](docs/mobile.png)

## What runs under the dashboard

- **Forecast.** Each round refits the previous VN1 model design on the available VN2 sales prefix. CatBoost MAE and LightGBM quantile estimates share equal weight before partial store-level seasonal adjustment. The retail adaptation combines this level (45%) with a recent availability-adjusted rate (55%), then applies a weekly seasonal factor bounded to 0.6–1.6. These are engineering choices. The earlier VN1 forecasting score does not measure inventory performance.
- **Scenarios.** The last 52 weeks yield 50 overlapping three-week paths per item. Flagged weeks use at least the mean projected level. The engine rescales historical sales toward the forecasts with a 0.35 smoothing constant, applies the demand multiplier and uses deterministic stratified rounding. Path averages can differ from the forecast, especially for sparse demand. Treat risk as a scenario frequency. These paths are dependent and do not capture every future shock.
- **Timing.** Receive W1 inbound, serve demand, discard lost sales and repeat with W2 inbound. Early risk counts paths with any unmet demand before W3. In W3 the new order arrives before sales. Shortage means strictly positive unmet demand. Zero closing stock alone does not count.
- **Decision.** For each path let z equal W3 demand minus remaining stock after W2. An order q costs holding rate × max(q − z, 0) plus shortage rate × max(z − q, 0). The nonnegative empirical quantile at shortage / (holding + shortage) minimizes the average one-week loss. Under a shared unit cap, the engine ranks blocks of units by declining marginal benefit. This is exact for this separable integer objective with identical capacity use per unit. It is a rolling one-week decision with no future inventory value beyond the W3 holding charge.
- **Evidence.** Each decision uses history through the prior Monday only. The replay updates stocks independently for each policy. Fixed setup costs of €913.80 are excluded. The six scored weeks run from April 29 through June 3, 2024. The dashboard compares the historical replay separately from its first-order scenario estimate. All 3,594 post-order probabilities in the default replay were below 20%. High-risk probability calibration is unverified.
- **Boundaries.** No automatic purchase orders, variable lead times, vendor budgets, pack constraints, expiration, transport costs or guaranteed service levels. A warehouse unit limit differs from a monetary budget. The browser has no backend, user accounts or persistent approval history.

## Reproduce

The checked-in round inputs are enough to rebuild the dashboard and rerun the policy with Node.js. The browser opens only the compiled HTML, which contains the initial snapshot and aggregate replay results.

```sh
node audit.cjs
node test.cjs
node build.cjs
```

For a complete rebuild including ML and verification with the organizer's simulator, use a fresh working copy. Tested with Python 3.14 and Node.js 26.

```sh
git clone --branch v1.0.1 --depth 1 https://github.com/SupChains/VN2.git ../VN2
python -m pip install -r requirements.txt
python model/build.py ../VN2
python model/check_client.py ../VN2
node audit.cjs
node test.cjs
node build.cjs
python ../VN2/vn2_simulate.py results/orders
```

The independent simulator should print €913.8 setup and €3,978.6 scored cost. Floating-point and model builds can vary by platform. The client integration check compares all 599 forecasts and rejects a missing week. Unit tests exhaustively compare each line with all useful order quantities and test 45 small capacity allocations against brute force.

Optional UI and portfolio asset checks use Playwright.

```sh
npm install --no-save playwright
npx playwright install chromium
node browser.cjs
node cover.cjs
node social.cjs
```

## Attribution

Vandeput, N. (2025). [VN2 Inventory Planning Challenge](https://supchains.com/vn2-inventory-competition/). Organized by Nicolas Vandeput (SupChains). Sponsored by Flieber, Daybreak and SupChains. [Source v1.0.1](https://github.com/SupChains/VN2/tree/v1.0.1) · [Archive](https://doi.org/10.5281/zenodo.23265105) · [CC BY 4.0](LICENSE-DATA).

The demo adapts anonymized weekly sales, stock flags, starting inventory, hierarchy and benchmark orders into forecasts, scenarios, summaries and charts. Preserve the attribution when sharing adaptations. The original simulator is external. Its [MIT notice](docs/MIT-SupChains.txt) is included for reference. No affiliation or endorsement is implied.
