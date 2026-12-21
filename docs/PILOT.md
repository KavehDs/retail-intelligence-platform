# Planner guide

## A three-minute walkthrough

1. Open **Retail Intelligence.html** directly in Chrome or Edge. The demo starts on April 15, 2024. The order arrives April 29. Read the early alerts before considering a normal order.
2. Open **Order queue**, choose **Early alerts** and inspect SKU 124 at store 14. Check receipts, the no-order risk and the residual risk. An early alert calls for a stock check or an urgent transfer. A normal order cannot fix it.
3. In **Scenario lab** set the unit cap to 900 and apply. Compare the number of constrained lines, shortage cost and holding cost. Increase the lost-unit cost to €3. Check how allocation changes under the same cap. Reset before returning to the demo.
4. **Export plan** includes all rows and assumptions. Use **Export filtered CSV** for the selected subset across pages. Order quantities are draft decisions. Get the planner's sign-off outside the app.
5. Open **Replay audit** for historical evidence. Its six weeks, benchmark and costs stay fixed when the planning scenario changes. The first screen estimates a single delivery week, so its cost difference will differ from the replay.

## Use client forecasts

Choose **Load data → Download example CSV**. Preserve the 114-column header, comma separator and chronological order. Supply one row per store and product. Blank cells, quoted fields, decimal commas and scientific notation are unsupported. Use 1–5,000 rows up to 8 MB.

| Columns | Contract |
|---|---|
| store, sku, dept | Nonnegative integer IDs up to nine digits. Map text or padded IDs to integer codes before export. |
| stock | Closing stock before week 1 |
| due_w1, due_w2 | Receipts at the start of weeks 1 and 2, excluded from stock |
| reference | Current proposed order arriving at the start of week 3 |
| forecast_w1 through forecast_w3 | Nonnegative baseline weekly unit forecasts, decimals allowed |
| sales_1 through sales_52 | Whole weekly units, oldest to newest, ending immediately before W1 |
| available_1 through available_52 | 1 if available, 0 if possibly stock-constrained |

Quantities are between 0 and 100,000 per field. Use anonymized identifiers. Check stock, reference orders and dates against source totals. Import replaces the active snapshot and resets policy settings. The browser does not persist the file across reloads. Exported CSVs remain on disk. Keep client files outside the project directory.

## Generate forecasts locally

For a complete weekly panel with at least 104 consecutive Mondays and meaningful sales variation, prepare two UTF-8 files outside the repository. Use integer codes without leading zeros. Each file must have exactly the following header in this order.

**inventory.csv**

```csv
store,sku,dept,stock,due_w1,due_w2,reference
14,124,3,11,0,0,30
```

**history.csv** (illustrative rows only)

```csv
store,sku,week,sales,available
14,124,2024-04-01,10,1
14,124,2024-04-08,12,1
```

Run the following command after installing the Python requirements. Use a new destination file on each run.

```sh
python model/client.py ../client-input ../snapshot.csv
```

Load the resulting CSV into the app. This refits the transferred model. Reserve future weeks for a chronological client evaluation before using it. New products and short histories need client-provided forecasts. The app does not infer a lost-sale penalty from revenue.

## Pilot acceptance

- Agree on the review date, time zone, two-week supplier lead time, unit definition, warehouse capacity, holding charges, lost margin and minimum acceptable fill rate. The demo uses euros and one uniform cost pair.
- Reconcile inventory and inbound receipts. Log unavailable lines and anomalies separately. Exclude items subject to incompatible constraints such as pack sizes or expiry.
- Run in parallel with existing replenishment for several complete ordering cycles. Save each dated input, assumption set, reference plan, recommendation and approved override. Track service by store and high-priority item, lost units, inventory unit-weeks and total cost.
- Treat unavailable sales as potentially censored. Agree on a demand reconstruction method or controlled pilot before attributing realized savings. Do not equate observed sales with all missed demand.
- Pause if service falls below the agreed floor, receipts drift, or inputs fail reconciliation. Retain the incumbent policy until approval. A live rollout requires access controls, protected data storage, monitoring, integration tests and an approval workflow.
