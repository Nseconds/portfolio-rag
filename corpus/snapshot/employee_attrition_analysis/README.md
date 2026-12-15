# Employee Attrition Prediction Dashboard

A Streamlit dashboard that explores the IBM HR Analytics dataset (1,470 employees) and predicts whether an employee is likely to leave.

## Results (stratified 80/20 test split)
| Model | ROC-AUC | Leavers caught (recall) | Precision |
|---|---|---|---|
| Random Forest (first version) | 0.80 | 17% | 0.57 |
| **Logistic regression, balanced classes (current)** | **0.81** | **64%** | 0.35 |

Only 16% of employees leave, so "always predict stays" already scores 84% accuracy. Accuracy alone is misleading here.
The current model is tuned to **catch leavers** (recall), because missing someone who quits costs a company more than a false alarm.

## Run
```bash
git clone https://github.com/Nseconds/employee_attrition_analysis.git
cd employee_attrition_analysis
pip install -r requirements.txt
python train.py          # optional: retrain and print the test report
streamlit run app.py
```
Tested on Python 3.13 with the versions in `requirements.txt`.

## Features
- Distribution charts: attrition, age, income, job role, overtime and more
- Prediction form for one employee, with the probability of leaving

## Data
IBM HR Analytics Employee Attrition & Performance (fictional data created by IBM data scientists), in `data/`.

## License
MIT. See [LICENSE](LICENSE).
