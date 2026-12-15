# Build the dashboard in Power BI: step by step

Time: about 2 hours the first time. You need **Power BI Desktop** (free, Windows, from the Microsoft Store).
Each step says *what* to click and *why*, so you learn it as you build.

---

## 0. Get the tables
```bash
pip install -r requirements.txt
python get_data.py     # downloads the 8 raw Olist CSVs (≈ 62 MB)
python etl.py          # builds the 7 model tables in data/model/ (≈ 30 s)
```
Why: Power BI is fastest when the heavy cleaning is done before loading. The ETL also adds the ML risk score.

## 1. Load the data
1. **Home → Get data → Text/CSV** → pick `data/model/fact_orders.csv` → **Transform Data** (not Load).
2. In Power Query, check the column types:
   - `purchase_date` → **Date**. `purchased_at`, `promised_date`, `delivered_at` → **Date/Time**.
   - `is_late`, `seller_shipped_late`, `review_score` → **Whole Number** (blanks are fine: they mean "not delivered" / "no review").
   - `late_risk`, `late_risk_out_of_time`, money and day columns → **Decimal Number**.
3. Repeat **New Source → Text/CSV** for the other 6 files. In `dim_date`, set `date` to **Date**.
4. **Close & Apply**.

Why: wrong types are the #1 beginner bug. A date stored as text cannot use time intelligence (month-over-month).

## 2. Build the star schema (Model view)
Drag to create these relationships (all **Many-to-one, single direction**):

| From (many) | To (one) |
|---|---|
| `fact_orders[purchase_date]` | `dim_date[date]` |
| `fact_orders[customer_state]` | `dim_state[state]` |
| `fact_orders[customer_id]` | `dim_customer[customer_id]` |
| `fact_orders[seller_id]` | `dim_seller[seller_id]` |
| `fact_order_items[order_id]` | `fact_orders[order_id]` |
| `fact_order_items[product_id]` | `dim_product[product_id]` |

Then:
- Select `dim_date` → **Table tools → Mark as date table** → column `date`.
- `dim_date[month]` → **Sort by column** → `month_num`. `dim_date[weekday]` → sort by `weekday_num`.
- `dim_state[lat]` → Data category **Latitude**; `lon` → **Longitude**; `state_name` → **State or Province**.
- Hide the ID columns in report view (right-click → Hide in report view) so the field list stays clean.

Why: a star schema (facts in the middle, dimensions around) keeps filters predictable and DAX simple. Interviewers ask about this.

## 3. Add the measures
1. **Home → Enter data** → name it `_Measures` → Load. (Delete its empty column later.)
2. Open `powerbi/measures.dax`. For each block: select `_Measures` → **New measure** → paste → Enter.
3. Format: `% ` measures → Percentage, 1 decimal. Revenue → Whole number with thousands separator.
4. In Model view, set **Display folder** for each measure (the `[1 Volume]`, `[2 Delivery promise]` names in the file).

Why: measures (not calculated columns) respond to every filter on the page. Keep them in one table so they are easy to find.

## 4. Apply the theme
**View → Themes → Browse for themes** → `powerbi/theme.json`. Colours: blue = volume, green = good, amber = warning, red = late/bad.

## 5. Build the 4 pages
Match the previews in `docs/preview/`. Canvas: 16:9. Leave a 20 px margin.

### Page 1: Overview (`1_overview.png`)
- 5 **Card** visuals: `Revenue`, `On-Time Rate %`, `Avg Review`, `Review Gap (On Time - Late)`, `Avg Promised Days` and `Avg Delivery Days`.
- **Line and clustered column chart**: X = `dim_date[year_month]`, Column = `Delivered Orders`, Line = `Late Rate %`.
- **Bar chart**: Y = `dim_state[state]`, X = `Late Rate %`, Top N filter = 12 by `Late Rate %`. Bar colour → **fx** → Field value → `Late Rate Colour`.
- **Slicers**: `dim_date[year]`, `dim_state[region]`.
- Title text box + a card showing the `Subtitle` measure.

### Page 2: Where the delay happens (`2_delay.png`)
- Cards: `Avg Approval Hours`, `Avg Seller Handling Days`, `Avg Carrier Transit Days`, `Late Rate % - Seller Late`, `Late Rate % - Seller On Time`.
- **Stacked area**: X = `year_month`, values = `Avg Seller Handling Days`, `Avg Carrier Transit Days`.
- **Matrix**: Rows = `fact_orders[seller_state]`, Columns = `fact_orders[customer_state]`, Values = `Late Rate %` → Cell elements → **Background colour** (green → red).
- Bonus: **Decomposition tree** on `Late Orders`, explain by `seller_state`, `customer_state`, `main_category`.

### Page 3: Customer experience (`3_experience.png`)
- Cards: `1-Star Share %` with a filter `is_late = 0`, again with `is_late = 1`; `Review Gap`.
- **Column chart**: X = `fact_orders[lateness_bucket]`, Y = `1-Star Share %`. Filter out "Not delivered".
- **Scatter**: Details = `dim_state[state]`, X = `Avg Delivery Days`, Y = `Avg Review`, Size = `Delivered Orders`.

### Page 4: Late-risk radar, ML (`4_risk.png`)
- Cards: `Late Rate % - Top 10% Risk (out-of-time)`, `Late Rate % - Test Period`, `Model Lift (Top 10%)`, `Open High-Risk Orders`.
- **Clustered column**: X = `fact_orders[risk_band]`, Y = `Late Rate %` (shows the model ranks well).
- **Table**: `route`, `Delivered Orders`, `Avg Late Risk`, `Late Rate %`. Filter `Delivered Orders` ≥ 150, sort by `Avg Late Risk`.
- **Table: orders to watch**: `order_id`, `customer_state`, `promised_date`, `late_risk`. Filter: `is_delivered = 0`, `risk_band = High`.

## 6. Check your numbers (no filters applied)
If these match, your model and measures are correct.

| Measure | Expected |
|---|---|
| Orders | 98,666 |
| Delivered Orders | 96,470 |
| Open Orders | 1,729 |
| Revenue | 15,846,280 |
| Late Rate % | 6.8% |
| Avg Delivery Days | 12.56 |
| Avg Promised Days | 23.74 |
| Avg Review | 4.09 |
| Seller Shipped Late % | 9.1% |
| High Risk Orders | 9,863 |
| 1-Star Share % | 11.4% |

## 7. Finish and publish
1. **File → Save as** `Delivery_Risk.pbix`. Also try **File → Save as → Power BI Project (.pbip)**: it saves the model as text files that look good on GitHub.
2. Export each page: **File → Export → Export to PDF**, and take PNG screenshots for the README and LinkedIn.
3. Optional (free with a work/school account): **Publish to Power BI Service** → **File → Embed → Publish to web** for a public link.

## Interview questions this project prepares you for
- *Why a star schema?* Fewer ambiguous filter paths, smaller model, simpler DAX.
- *Measure vs calculated column?* Measures are computed at query time for the current filter context; columns are stored per row.
- *What does CALCULATE do?* Changes the filter context, then evaluates the expression.
- *How did you validate the ML model?* Temporal split: trained on orders before April 2018, tested on later months. The score uses only facts known at purchase.
