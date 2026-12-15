# Bengaluru House Price Prediction

Predicts the price of a home in Bengaluru from its location, area (sq ft), number of bedrooms (BHK) and bathrooms.

[View the notebook](bengaluru_house_price_prediction.ipynb)

## Data
[Bengaluru House Price Data](https://www.kaggle.com/datasets/amitabhajoy/bengaluru-house-price-data) (Kaggle): 13,320 listings with area type, location, size, total sq ft, bathrooms, balconies and price (in lakhs).

## Steps
1. **Cleaning:** dropped unused columns and missing rows, turned "2 BHK" / "4 Bedroom" into a number, converted sq-ft ranges like "1195 - 1440" to their average.
2. **Feature engineering:** price per sq ft; grouped locations with 10 or fewer listings into "other".
3. **Outlier removal:** homes under 300 sq ft per bedroom, price-per-sq-ft outliers per location (beyond one standard deviation), cases where a bigger flat costs less than a smaller one in the same area, and homes with far more bathrooms than bedrooms. 7,251 listings remain.
4. **Model:** one-hot encoded locations, then compared Linear Regression, Lasso and Decision Tree with `GridSearchCV` and 5-fold shuffle-split cross-validation.

## Results
| Model | Mean CV R² |
|---|---|
| **Linear Regression** | **0.82** |
| Lasso | 0.79 |
| Decision Tree | 0.71 |

Linear Regression scores **R² = 0.85** on the held-out 20% test set. The trained model and the column list are exported (`pickle` + `columns.json`) so they can be used behind an API or web form.

## Run it
```bash
pip install -r requirements.txt
# download Bengaluru_House_Data.csv from Kaggle into data/
jupyter notebook bengaluru_house_price_prediction.ipynb
```

## Credits
Built while following the Codebasics "Real Estate Price Prediction" tutorial series, as part of learning end-to-end regression projects.

## License
MIT. See [LICENSE](LICENSE).
