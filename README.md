<div align="center">

# 🌫️ IoT Air Quality Monitoring with XGBoost on ESP32

**Real-time AQI categorization on a low-cost ESP32, using a PMS7003 dust sensor, a DHT11 and an XGBoost model that runs on the device.**

![Python](https://img.shields.io/badge/Python-3.10-3776AB?logo=python&logoColor=white)
![XGBoost](https://img.shields.io/badge/XGBoost-1.7.6-EB5E28)
![scikit-learn](https://img.shields.io/badge/scikit--learn-1.5-F7931E?logo=scikitlearn&logoColor=white)
![ESP32](https://img.shields.io/badge/ESP32-TinyML-E7352C?logo=espressif&logoColor=white)
![Arduino](https://img.shields.io/badge/Arduino-IDE-00878F?logo=arduino&logoColor=white)
<br>
![Node.js](https://img.shields.io/badge/Node.js-Express-339933?logo=nodedotjs&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-47A248?logo=mongodb&logoColor=white)
![React](https://img.shields.io/badge/React-Vite-61DAFB?logo=react&logoColor=black)
![Test accuracy](https://img.shields.io/badge/test%20accuracy-99.2%25-brightgreen)
![AQI standard](https://img.shields.io/badge/AQI-CPCB%20India-blue)

[Overview](#-overview) •
[Results](#-results) •
[Hardware](#-hardware--wiring) •
[Quick start](#-quick-start) •
[Data](#-data-sources) •
[Structure](#-project-structure)

</div>

---

## 📌 Overview

An ESP32 reads **PM2.5, PM10, temperature and humidity**, and classifies the air into a **CPCB (India) AQI category**
on the microcontroller, with no cloud needed. When Wi-Fi is available, each reading is also sent to a web dashboard.

```mermaid
flowchart LR
    A["PMS7003<br/>PM2.5 · PM10"] --> C["ESP32"]
    B["DHT11<br/>Temp · Humidity"] --> C
    C --> D["XGBoost model<br/>(C code on device)"]
    D --> E["AQI category<br/>Serial monitor"]
    D -- "Wi-Fi POST" --> F["Express API"]
    F --> G[("MongoDB")]
    F --> H["React dashboard"]
```

**AQI categories:** 🟢 Good · 🟢 Satisfactory · 🟡 Moderate · 🟠 Poor · 🔴 Very Poor
<sub>(Severe exists in CPCB but never occurs in this dataset; the highest AQI is 380.)</sub>

### ✨ Features

- ⚡ **On-device inference:** the model is compiled to plain C and works offline
- ✅ **Verified export:** the ESP32 model gives the same prediction as Python on every one of the 3,287 days
- 🔒 **Reliable sensor reading:** PMS7003 frames are checksum-checked, and failed reads are skipped
- 📡 **Live dashboard:** readings are uploaded over Wi-Fi to Express + MongoDB and shown in React
- 🔁 **Reproducible pipeline:** notebooks run end-to-end with pinned package versions

---

## 📊 Results

Trained on **2015–2021** and tested on **2022–2023** (730 days the model never saw).

| Model | Test accuracy | Macro F1 | 5-fold CV accuracy |
|---|:---:|:---:|:---:|
| **XGBoost (DART)** | **99.18%** | **0.983** | 99.20 ± 0.62% |
| Random Forest | 99.45% | 0.985 | 99.11 ± 0.79% |
| Decision Tree | 99.45% | 0.985 | 99.62 ± 0.35% |
| SVM (RBF) | 94.25% | 0.900 | 91.13 ± 3.05% |
| CPCB formula (reference) | 100% | 1.000 | – |

<p align="center">
  <img src="figures/confusion_matrix.png" width="46%" alt="Confusion matrix">
  &nbsp;
  <img src="figures/feature_importance.png" width="46%" alt="Feature importance">
</p>

> [!NOTE]
> The AQI labels are computed from PM2.5 and PM10 with the CPCB formula, so the formula scores 100% by definition.
> The models learn to reproduce it. PM2.5 (66%) and PM10 (34%) drive almost all predictions. The tree models differ
> by only 2 test days (6 vs 4 errors out of 730).

---

## 🔌 Hardware & Wiring

| Sensor | Sensor pin | ESP32 pin |
|---|---|---|
| **PMS7003** (PM2.5, PM10) | VCC | **5V / VIN** |
| | GND | GND |
| | TX | **GPIO16** (RX2) |
| | RX | **GPIO17** (TX2) |
| **DHT11** (temperature, humidity) | VCC | **3.3V** |
| | DATA | **GPIO4** |
| | GND | GND |
| **MQ135** (gas, test sketch only) | VCC / GND | 5V / GND |
| | A0 | **GPIO34** (through a voltage divider) |

<details>
<summary><b>⚠️ Wiring tips</b></summary>

- PMS7003 **TX goes to ESP32 RX** (GPIO16), crossed over. The sensor needs 5 V for its fan, but its data pins are 3.3 V.
- On a bare PMS7003 connector: pins 1–2 VCC, 3–4 GND, 7 RX, 9 TX; leave 5 (RESET) and 10 (SET) unconnected.
- A bare 4-pin DHT11 needs a 10 kΩ pull-up between DATA and VCC. 3-pin modules already have one.
- MQ135 A0 can exceed 3.3 V when powered from 5 V. Use a divider (for example 10 kΩ + 20 kΩ) before GPIO34.
- Connect all grounds together. The ESP32 only joins **2.4 GHz** Wi-Fi.

</details>

**Arduino libraries:** ESP32 board package (Espressif), *DHT sensor library* + *Adafruit Unified Sensor* (Adafruit).

---

## 🚀 Quick Start

<details open>
<summary><b>1️⃣ Train the model (Python)</b></summary>

```bash
conda create -n apm -c conda-forge python=3.10
conda activate apm
pip install -r requirements.txt
```

Run the notebooks in order (open them from `notebooks/` or the repo root):

| # | Notebook | Output |
|:-:|---|---|
| 1 | `01_data_preparation.ipynb` | merged dataset + AQI labels, EDA plots |
| 2 | `02_model_training.ipynb` | `models/xgb_model.json`, results, figures |
| 3 | `03_export_to_c.ipynb` | `firmware/aqi_node/xgb_model.h` |

</details>

<details>
<summary><b>2️⃣ Flash the ESP32</b></summary>

1. Copy `firmware/aqi_node/secrets.example.h` to **`secrets.h`** and fill in:
   ```cpp
   #define WIFI_SSID     "your-wifi"
   #define WIFI_PASSWORD "your-password"
   #define SERVER_URL    "http://<your-PC-IP>:5000/api/air-quality"
   ```
   `secrets.h` is git-ignored, so your credentials stay on your PC. Find your PC's IP with `ipconfig`.
2. Open `firmware/aqi_node/aqi_node.ino` in the Arduino IDE, select your ESP32 board, and upload.
3. Open the Serial Monitor at **115200 baud**:
   ```
   Temperature: 28.0 C | Humidity: 74.0 %
   PM2.5: 45 ug/m3 | PM10: 80 ug/m3
   AQI Category: Satisfactory (class 1, p=0.38)
   Inference time: … us | Free heap: … bytes
   ```

</details>

<details>
<summary><b>3️⃣ Run the dashboard</b></summary>

```bash
# Backend: http://localhost:5000
cd web/backend
cp .env.example .env      # put your MongoDB connection string in URL
npm install
node server.js

# Frontend
cd web/frontend
npm install
npm run dev
```

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/air-quality` | add a reading (used by the ESP32) |
| `GET` | `/api/air-quality/latest` | latest reading |
| `GET` | `/api/air-quality/history` | all readings (`?limit=`) |

</details>

---

## 📚 Data Sources

| Data | Source |
|---|---|
| PM2.5, PM10 | [India City Air Quality Index Dataset (2015–2023)](https://www.kaggle.com/datasets/tushardobal/india-city-air-quality-index-dataset-20152023), Kaggle, T. Dobal (CC0), Chennai rows |
| Temperature, humidity | [Open-Meteo Historical Weather API](https://open-meteo.com/), Chennai (13.08° N, 80.27° E), daily means |
| AQI and category | Computed in this project with CPCB breakpoints ([`src/aqi_utils.py`](src/aqi_utils.py)) |

3,287 daily records from **2015-01-01 to 2023-12-31**, joined on date.

> [!IMPORTANT]
> The Kaggle dataset does not document how it was collected, and its values look synthetic or imputed
> (no missing days, values fixed at round minimums). Treat the results as a **proof of concept** until they are
> validated on CPCB monitoring-station data.

---

## 📁 Project Structure

```
├── notebooks/          01 data prep → 02 training → 03 export to C
├── src/
│   ├── aqi_utils.py    CPCB AQI computation
│   └── export_c.py     model JSON → ESP32 C header (applies DART weights)
├── data/               raw/ (Kaggle + Open-Meteo) and processed/
├── models/             xgb_model.json · labels.json · results.json
├── figures/            confusion matrix, feature importance, class distribution
├── firmware/
│   ├── aqi_node/       main ESP32 sketch + generated xgb_model.h
│   └── sensor_tests/   pms7003_test · dht11_wifi_test · mq135_test
├── web/
│   ├── backend/        Express + MongoDB API
│   └── frontend/       React + Vite dashboard
└── requirements.txt
```

---

## 🔭 Future Work

- [ ] Validate on CPCB station data, with a reference monitor placed next to the sensor
- [ ] Humidity correction / calibration for the PMS7003
- [ ] Add gas sensors (CO, NO₂, SO₂)
- [ ] Explainability with SHAP
- [ ] Over-the-air (OTA) model updates

<div align="center">
<sub>Built for SDG 13: Climate Action 🌍</sub>
</div>
