# Sleep Data Analysis

Exploratory analysis of how age, physical activity, diet, sleep timing, sleep disorders and medication relate to sleep quality, in Python.

[Open the notebook on Kaggle](https://www.kaggle.com/code/nseconds/sleep-data-analysis) · [View it here](sleep-data-analysis.ipynb)

## Data
[Health and Sleep Statistics](https://www.kaggle.com/datasets/hanaksoy/health-and-sleep-statistics) (Kaggle): 100 people, 12 columns (age, gender, sleep and wake times, daily steps, calories burned, physical activity level, dietary habits, sleep disorders, medication use, sleep quality).

## What I found
- **Age vs sleep quality:** strong negative correlation (r = −0.85): sleep quality drops with age in this sample.
- **Activity:** daily steps (r = 0.98) and calories burned (r = 0.97) track sleep quality most closely. A linear regression on calories burned explains 95% of the variance (R² = 0.95).
- **Sleep duration:** a linear model on sleep hours gives R² = 0.84.
- **Gender:** women in this sample report better sleep quality and more physical activity than men.
- Also compared: dietary habits, sleep disorders and medication use against sleep quality.

> The dataset is small (100 rows) and its author says it is made-up practice data, so these are patterns in this sample, not real-world conclusions.

## Run it
```bash
pip install -r requirements.txt
jupyter notebook sleep-data-analysis.ipynb
```
Download the CSV from Kaggle first and update the `read_csv` path in the first cell.

## Tools
Python · pandas · NumPy · Matplotlib · Seaborn · scikit-learn

## License
MIT. See [LICENSE](LICENSE).
