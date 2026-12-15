# Kerala Rainfall: Trends and Predictability (1901–2017)

How has rain in Kerala changed over 117 years, and can past rainfall alone predict what comes next? This project tests that honestly: every model is trained on **1901–1990** and judged on **1991–2017**, years it never saw, against simple baselines it has to beat.

![Annual rainfall](results/annual_trend.png)

## Key findings

| Question | Answer |
|---|---|
| Is Kerala getting less rain? | **Yes, slowly.** Annual rainfall falls by about **33 mm per decade** (p = 0.005; Mann-Kendall p = 0.013). Monsoon rain (June–September) falls by about 24 mm per decade (p = 0.02). |
| Can a model forecast next month's rain from past months? | **Not better than the long-term average.** Gradient boosting on recent months: 79.5 mm average error. Simply predicting each month's historical median: **72.1 mm**. |
| Does rain before June tell us how the monsoon will be? | **No.** March–May rain and June–September rain are unrelated (r = −0.02). A classifier for deficient / normal / excess monsoon does worse than always saying "normal" (44% vs 67% accuracy). |

**What this means:** month-to-month rain in Kerala behaves almost like random variation around a strong seasonal cycle. Real monsoon forecasts (like IMD's) rely on ocean and atmosphere signals such as El Niño (ENSO) and the Indian Ocean Dipole, not on past rainfall alone. Adding those indices is the natural next step.

## Results in detail

**Monthly forecast** (mean absolute error on 1991–2017, lower is better)

| Method | Error (mm) |
|---|---|
| Same month last year | 100.3 |
| Long-term monthly average | 73.8 |
| Gradient boosting (lags, rolling mean, season) | 79.5 |
| **Long-term monthly median** | **72.1** |

![Monthly forecast](results/monthly_forecast.png)

**Monsoon outlook** (deficient / normal / excess, using IMD's ±20% thresholds against the 1901–1990 average of 2,028 mm)

| Method | Accuracy on 1991–2017 |
|---|---|
| Always "normal" | 66.7% |
| Random forest | 44.4% |
| Logistic regression | 25.9% |

![Seasonal cycle](results/seasonal_cycle.png)

## Run it

```bash
git clone https://github.com/Nseconds/rainfallpredict.git
cd rainfallpredict
pip install -r requirements.txt
python rainfall.py          # prints the metrics, writes results/
```

## Project structure

```
├── rainfall.py                         # trends, monthly forecast, monsoon outlook
├── data/kerala_rainfall_1901_2017.csv  # monthly rainfall, mm
└── results/                            # metrics.json and charts
```

## Data
Monthly rainfall for the Kerala meteorological sub-division, 1901–2017, from India's Open Government Data platform ([data.gov.in](https://data.gov.in/resource/sub-divisional-monthly-rainfall-1901-2017)), via [OpenML dataset 43806](https://www.openml.org/d/43806) (Open Database License).

## License
Code: MIT, see [LICENSE](LICENSE). Data: see the source above.
