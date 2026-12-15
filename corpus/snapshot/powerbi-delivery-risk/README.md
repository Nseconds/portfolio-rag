# Delivery Promise & Late-Risk Dashboard (Power BI + ML)

**Question:** when an online order arrives later than promised, what does it cost, where does the delay happen, and can we see it coming *before* the parcel ships?

> **Status:** data pipeline, star schema, DAX measures, ML late-risk model and page designs are done. The Power BI report file (`.pbix`) is being built from them; the images below are Python previews of those pages.

Data: 98,666 real orders from **Olist**, a Brazilian marketplace (2016–2018, public dataset, CC BY-NC-SA 4.0).
Stack: Python (pandas, scikit-learn) for ETL and ML → star schema → **Power BI** (DAX, 4 report pages).

![Overview](docs/preview/1_overview.png)

## Key findings
All figures are computed by `etl.py` from the data (see `docs/model_report.json`).

| Finding | Number |
|---|---|
| Orders delivered after the promised date | **6.8%** of 96,470 delivered orders |
| Average review: on time vs late | **4.28 vs 2.26** (out of 5) |
| Share of 1-star reviews: on time vs late | **6.9% vs 54.2%** |
| 1-star share when 8+ days late | **70%** |
| Late rate when the seller hands over late vs on time | **20.8% vs 5.4%** |
| Late rate: same-state vs cross-state shipping | **4.5% vs 8.1%** |
| Worst customer state | **Alagoas (AL): 21.4% late** |
| Promise vs reality | promised **23.7 days**, delivered in **12.6** on average |
| Black Friday month (Nov 2017) late rate | **12.4%**, almost double the average |

**So what:** the promise date is very padded (11 days of buffer), yet 1 in 15 orders still misses it, and a late order is roughly 8x more likely to get 1 star. The biggest controllable cause is **sellers handing over late**. Fixing the riskiest Northeast routes from São Paulo would cut the most 1-star reviews.

## The ML part: late-risk score at purchase time
- Gradient-boosting classifier (`HistGradientBoostingClassifier`) using only what is known when the order is placed: promised days, seller and customer state, distance, freight, weight and size, category, payment, time of purchase.
- **Honest validation:** trained on orders before 1 Apr 2018 (64,320) and tested on later months (32,150). No random split, so there is no peeking into the future.
- Result on the future months: **ROC-AUC 0.70**. The riskiest 10% of orders were late **11.0%** of the time vs a **4.4%** average, a **2.5x lift**.
- Limit: a moderate model. The test period had fewer late orders than training (the Feb–Mar 2018 spike is in training), and carrier and weather data are not in the dataset. The scores are good for *ranking* orders, not as exact probabilities.

![Risk](docs/preview/4_risk.png)

## Dashboard pages
1. **Overview:** revenue, on-time rate, review gap, late rate by month and by state.
2. **Where the delay happens:** approval, seller handling and carrier transit; a route matrix with conditional colour.
3. **Late = lost customer:** 1-star share by days late; delivery speed vs review by state.
4. **Late-risk radar (ML):** out-of-time model check, riskiest routes, open high-risk orders to act on.

Previews of all 4 pages are in [`docs/preview/`](docs/preview). They are rendered in Python from the same tables, as a blueprint for the Power BI build.

## Run it
```bash
pip install -r requirements.txt
python get_data.py   # download raw CSVs
python etl.py        # star schema + ML score -> data/model/
python preview.py    # optional: page previews
```
Then follow **[docs/BUILD_GUIDE.md](docs/BUILD_GUIDE.md)** to build the report in Power BI Desktop. The guide covers relationships, every DAX measure (in `powerbi/measures.dax`), the theme (`powerbi/theme.json`) and a "check your numbers" table.

## Data model
```
dim_date ─┐            ┌─ dim_customer
dim_state ─┼─ fact_orders ─┼─ dim_seller
          │      │
          │  fact_order_items ── dim_product
```
`fact_orders` holds one row per order with delivery timings, promise gap, review and ML risk. `fact_order_items` holds one row per item with price and freight.

## Credits
Dataset: Olist, "Brazilian E-Commerce Public Dataset" (Kaggle, CC BY-NC-SA 4.0). Non-commercial portfolio use.

## License
Code: MIT, see [LICENSE](LICENSE). Data keeps its original licence (see above).
