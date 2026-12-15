# Tomato Leaf Disease Detection (DenseNet121)

Upload a photo of a tomato leaf and the app tells you which of 10 classes it belongs to (9 diseases or healthy), with a confidence score.

This is my **first version** of the project: transfer learning with a frozen **DenseNet121**. The improved version, with a fine-tuned MobileNetV2 (97.1% validation accuracy) and an admin dashboard, is in [Tomato-Leaf-Disease-Detection-](https://github.com/Nseconds/Tomato-Leaf-Disease-Detection-).

## Results

Validation accuracy levelled off at about **95–96%** after ~45 epochs (early stopping on validation loss).

| Accuracy | Loss |
|---|---|
| ![Accuracy](docs/training_accuracy.png) | ![Loss](docs/training_loss.png) |

## How it works

1. **Data:** [Tomato leaf disease dataset](https://www.kaggle.com/datasets/kaustubhb999/tomatoleaf) (Kaggle), 10 classes, `train/` and `val/` folders.
2. **Model:** DenseNet121 pre-trained on ImageNet (frozen) → BatchNorm → Dense 256 → Dropout 0.35 → BatchNorm → Dense 120 → softmax over 10 classes. Images are 256×256, scaled to 0–1.
3. **App:** a Flask page where you upload a leaf photo; the model returns the class and confidence.

## Project structure

```
├── train.py              # trains the model, saves model/, labels and training plots
├── app/
│   ├── app.py            # Flask web app
│   ├── templates/index.html
│   └── static/styles.css
├── docs/                 # training curves
└── requirements.txt
```

## Run it

```bash
git clone https://github.com/Nseconds/Tomato-leaf-disease-detection-using-cnn.git
cd Tomato-leaf-disease-detection-using-cnn
pip install -r requirements.txt

# 1. Download the dataset from Kaggle and unzip it, e.g. to data/tomato/ (with train/ and val/ inside)
python train.py --data data/tomato          # saves model/tomato_leaf_disease_model.h5

# 2. Start the web app
python app/app.py                           # open http://127.0.0.1:5000
```

The trained model is not stored in the repo because of its size; `train.py` recreates it.

## License
MIT. See [LICENSE](LICENSE).
