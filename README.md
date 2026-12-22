# IoT-Based Air Quality Categorization using TinyML and XGBoost

## Project Overview

This project implements a real-time IoT air quality monitoring and classification system. An ESP32 reads a
PMS7003 particulate sensor and a DHT11 temperature/humidity sensor, classifies the air quality into a CPCB AQI
category **on the device** with an XGBoost model compiled to C, and optionally uploads each reading to a web
dashboard (Node/Express + MongoDB + React).

Inputs (in this order, everywhere in the code):

```
[PM2.5 (ug/m3), PM10 (ug/m3), Temperature (C), Humidity (%)]
```

Output: one of the CPCB (India) AQI categories present in the training data:
`Good, Satisfactory, Moderate, Poor, Very Poor` (the dataset contains no Severe days, max AQI = 380).

---

## Data Sources

| Columns | Source |
|---|---|
| `pm25`, `pm10` (also `no2`, `so2`, `co`, `o3`, used only in EDA) | Kaggle: **India City Air Quality Index Dataset (2015–2023)**, T. Dobal, https://www.kaggle.com/datasets/tushardobal/india-city-air-quality-index-dataset-20152023 (CC0). Chennai rows only. |
| `temp`, `humidity` | **Open-Meteo Historical Weather API**, https://open-meteo.com/: Chennai (13.0827 N, 80.2707 E), daily `temperature_2m_mean` and `relative_humidity_2m_mean`, timezone Asia/Kolkata |
| `aqi`, `aqi_category` | **Computed in this project** from PM2.5 and PM10 using CPCB breakpoints (`src/aqi_utils.py`). The Kaggle dataset's own AQI columns are discarded. |

* Period: 2015-01-01 to 2023-12-31, 3,287 daily records (inner join on date).
* **Limitation:** the Kaggle dataset documents no collection methodology, has no missing days, and its values sit at
  fixed floors (for example 105 days with PM2.5 exactly 5.0). It is likely synthetic or imputed, so the
  results should be treated as a proof of concept until validated on CPCB station data.

Files:

* `data/raw/chennai_pollutants_kaggle.csv`: Chennai rows of the Kaggle file. If you download the full Kaggle CSV to
  `data/raw/india_city_aqi_2015_2023.csv`, `notebooks/01_data_preparation.ipynb` rebuilds this file from it.
* `data/raw/openmeteo_chennai_daily.csv`: cached Open-Meteo response (downloaded automatically if missing).
* `data/processed/chennai_aqi_dataset.csv`: merged dataset with recomputed AQI labels.

---

## Model

| Item | Value |
|---|---|
| Algorithm | XGBoost classifier, DART booster |
| Hyperparameters | `n_estimators=100, max_depth=3, learning_rate=0.05, rate_drop=0.1, colsample_bytree=0.5` (fixed, not tuned) |
| Trees | 500 (100 rounds x 5 classes) |
| Split | time-based: train 2015–2021 (2,557 days), test 2022–2023 (730 days) |
| Validation | 5-fold `TimeSeriesSplit` on the training years |

### Results (test set 2022–2023, from `models/results.json`)

| Model | Train acc. | Test acc. | Test macro-F1 | CV acc. (mean ± std) |
|---|---|---|---|---|
| XGBoost (DART) | 0.9996 | 0.9918 | 0.9828 | 0.9920 ± 0.0062 |
| Random Forest | 1.0000 | 0.9945 | 0.9851 | 0.9911 ± 0.0079 |
| Decision Tree | 1.0000 | 0.9945 | 0.9851 | 0.9962 ± 0.0035 |
| SVM (RBF) | 0.9480 | 0.9425 | 0.9001 | 0.9113 ± 0.0305 |
| CPCB formula (reference) | – | 1.0000 | 1.0000 | – |

Feature importance (XGBoost, gain): PM2.5 0.657, PM10 0.336, Humidity 0.004, Temperature 0.004.

Notes:
* The labels are defined by the CPCB formula on PM2.5/PM10, so the formula itself is 100% accurate by construction,
  and the models are learning to reproduce it. Temperature and humidity contribute almost nothing.
* XGBoost, Random Forest and Decision Tree are within 2 misclassified test days of each other (6 vs 4 errors out of 730).

Figures: `figures/aqi_category_distribution.png`, `figures/confusion_matrix.png`, `figures/feature_importance.png`.

---

## Hardware

| Component | Connection |
|---|---|
| ESP32 dev board | USB power |
| PMS7003 (PM2.5, PM10) | PMS TX -> GPIO16 (RX2), PMS RX -> GPIO17 (TX2), 5 V, GND |
| DHT11 (temperature, humidity) | DATA -> GPIO4, 3.3 V, GND |

Firmware (`firmware/aqi_node/`):

* Reads a fresh PMS7003 frame and verifies its checksum, using the *atmospheric environment* PM2.5/PM10 values
  (frame bytes 12–15).
* Runs `score()` from `xgb_model.h` and prints the category, its probability, the inference time (µs) and free heap.
* POSTs each reading to the backend when Wi-Fi is available. Inference works offline.

Sensor test sketches in `firmware/sensor_tests/`: `pms7003_test`, `dht11_wifi_test` (sensor + Wi-Fi), `mq135_test` (gas sensor, not used by the model).

Arduino libraries: ESP32 board package (Espressif), "DHT sensor library" (Adafruit) + "Adafruit Unified Sensor".

---

## How to Reproduce

### 1. Python environment

```bash
conda create -n apm -c conda-forge python=3.10
conda activate apm
pip install -r requirements.txt
```

### 2. Run in this order

The notebooks can be opened from `notebooks/` or the repository root; their first cell switches to the root.

| Step | File | Produces |
|---|---|---|
| 1 | `notebooks/01_data_preparation.ipynb` | `data/processed/chennai_aqi_dataset.csv`, EDA plots, `figures/aqi_category_distribution.png` |
| 2 | `notebooks/02_model_training.ipynb` | `models/xgb_model.json`, `models/labels.json`, `models/results.json`, confusion matrix + feature importance figures |
| 3 | `notebooks/03_export_to_c.ipynb` (or `python src/export_c.py`) | `firmware/aqi_node/xgb_model.h` |

`src/export_c.py` writes each tree as float if/else C code and applies the DART tree weights (m2cgen ignores them).
The generated header was checked against `predict_proba` on all 3,287 rows: identical predictions, max
probability difference 6.8e-7. Class labels and the feature order are written into the header from
`models/labels.json`, so the firmware always matches the trained model.

### 3. Flash the ESP32

1. Copy `firmware/aqi_node/secrets.example.h` to `secrets.h` and set `WIFI_SSID`, `WIFI_PASSWORD`, `SERVER_URL`
   (use the PC's LAN IP, for example `http://192.168.1.100:5000/api/air-quality`). `secrets.h` is git-ignored.
2. Open `firmware/aqi_node/aqi_node.ino` in the Arduino IDE, select the ESP32 board, upload, and open the Serial Monitor at 115200 baud.
3. The flash / RAM figures for the paper come from the Arduino IDE compile output, and the inference time from the serial log.

### 4. Web dashboard

```bash
# backend
cd web/backend
cp .env.example .env        # set the MongoDB connection string in URL
npm install
node server.js              # http://localhost:5000

# frontend
cd web/frontend
npm install
npm run dev
```

API: `POST /api/air-quality`, `GET /api/air-quality`, `GET /api/air-quality/latest`, `GET /api/air-quality/history`.

---

## Repository Layout

```
APM/
├── notebooks/
│   ├── 01_data_preparation.ipynb   merge sources, compute AQI labels, EDA
│   ├── 02_model_training.ipynb     training, baselines, CV, evaluation
│   └── 03_export_to_c.ipynb        runs src/export_c.py
├── src/
│   ├── aqi_utils.py                CPCB AQI computation (used by the notebooks)
│   └── export_c.py                 model JSON -> ESP32 C header
├── data/
│   ├── raw/                        Kaggle (Chennai rows) + Open-Meteo weather
│   └── processed/                  merged dataset with AQI labels
├── models/                         xgb_model.json, labels.json, results.json
├── figures/                        figures for the paper
├── firmware/
│   ├── aqi_node/                   main ESP32 sketch + generated xgb_model.h
│   └── sensor_tests/               pms7003_test, dht11_wifi_test, mq135_test
├── web/
│   ├── backend/                    Express + MongoDB API
│   └── frontend/                   React + Vite dashboard
└── requirements.txt
```

---

## Future Enhancements

- Validation on CPCB monitoring-station data and co-location with a reference monitor
- Sensor calibration (humidity correction for the PMS7003)
- Integration of additional gas sensors (CO, NO₂, SO₂)
- Explainable AI using SHAP
- Over-the-Air (OTA) model updates
