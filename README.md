<div align="center">

# 🌾 KrishimitraAI
### *Your AI-Powered Agricultural Companion for Rural India*

**Smart India Hackathon 2026 — Problem Statement SIH25076**

[![FastAPI](https://img.shields.io/badge/FastAPI-0.104-009688?style=for-the-badge&logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18-61DAFB?style=for-the-badge&logo=react)](https://react.dev)
[![Python](https://img.shields.io/badge/Python-3.10+-3776AB?style=for-the-badge&logo=python)](https://python.org)
[![ONNX](https://img.shields.io/badge/ONNX-Runtime-005CED?style=for-the-badge&logo=onnx)](https://onnxruntime.ai)
[![XGBoost](https://img.shields.io/badge/XGBoost-Ensemble-FF6600?style=for-the-badge)](https://xgboost.readthedocs.io)

</div>

---

## 🔴 The Problem

India loses **₹90,000 crore** in agricultural produce annually due to preventable crop diseases, inefficient resource use, and delayed market intelligence. In **Odisha's 30 districts**, the challenge is acute:

| Challenge | Impact |
|---|---|
| Delayed disease diagnosis | 20–40% yield loss per season for 4.2M farming households |
| No localised yield forecasting | Farmers cannot plan input spend or credit requirements |
| Market information asymmetry | Middlemen capture 30–45% of farm-gate margin |
| Connectivity gaps | 60%+ villages have intermittent or no internet in tribal belts |
| Language barrier | ~45% of Odisha farmers are Odia-only speakers |

> **KrishimitraAI directly addresses all five pain points** with a single, offline-capable, bilingual agritech platform.

---

## 💡 Our Unique Innovation

### Dual-Mode Hybrid Disease Detection Architecture

```
Farmer has crop disease concern
        │
        ├──[Has Smartphone Camera?]──YES──► ONNX Vision Scanner
        │                                    (EfficientNet, offline, <2s)
        │                                    └─► Instant diagnosis + treatment
        │
        └──[No camera / Low bandwidth]──► Interactive Q&A Engine
                                          (Rule-based expert system)
                                          └─► 6-question decision tree
                                              → Differential diagnosis
                                              → Government subsidy links
```

**Why this matters:** No other solution in the SIH ecosystem offers *both* a computer-vision pipeline and a structured Q&A fallback that works without internet.

### Hyper-Localised Ensemble ML Yield Prediction

```
Input Matrix (13 features)                 Ensemble Output
┌─────────────────────────┐               ┌──────────────────────────────┐
│ • Crop Name + Season    │──[Feature     │ RandomForest prediction       │
│ • District (1 of 30)    │   Engineering]│ XGBoost prediction    ←──────│──► Weighted
│ • Soil N/P/K + pH       │──────────────►│ 65% XGB + 35% RF ensemble    │    Ensemble
│ • Soil Moisture %       │               └──────────────────────────────┘       │
│ • Historical Temp/Rain  │                         │                            │
│ • Historical Humidity   │               ┌──────────────────────────────┐       │
│ • Active Disease Flags  │               │ Agronomic Physics Layer       │◄──────┘
└─────────────────────────┘               │ • Water-stress factor         │
                                          │ • Crop water need (mm)        │
                                          │ • pH correction factor        │
                                          │ • Disease yield penalty       │
                                          └──────────────────────────────┘
                                                       │
                                          ┌──────────────────────────────┐
                                          │ Final Output (kg/ha)         │
                                          │ + Confidence interval        │
                                          │ + Limiting factors           │
                                          │ + Best practice advisory     │
                                          └──────────────────────────────┘
```

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          KrishimitraAI Platform                         │
│                                                                         │
│  ┌─────────────────────────────────────────────────────────────────┐   │
│  │                    React Frontend (TailwindCSS)                  │   │
│  │  Dashboard │ Yield Prediction │ Disease Detection │ Market Prices│   │
│  │  District Tracking │ Bilingual Chatbot │ Government Schemes      │   │
│  └──────────────────────────────┬──────────────────────────────────┘   │
│                                 │ REST (JSON)                           │
│  ┌──────────────────────────────▼──────────────────────────────────┐   │
│  │               FastAPI Backend (Uvicorn ASGI)                     │   │
│  │  /predict-yield   /disease-detection/*   /market-prices          │   │
│  │  /pest-alerts     /government-schemes    /districts/*  /chat     │   │
│  └──────┬──────────────────────────────────────────────────────────┘   │
│         │                                                               │
│  ┌──────▼──────────────────────────────────────────────────────────┐   │
│  │                      ML / AI Runtime Layer                       │   │
│  │                                                                   │   │
│  │  ┌──────────────────┐  ┌─────────────────┐  ┌───────────────┐  │   │
│  │  │  ONNX Runtime    │  │  Scikit-learn   │  │  BilingualBot  │  │   │
│  │  │  (Vision Scan)   │  │  + XGBoost      │  │  (EN + Odia)  │  │   │
│  │  │  EfficientNet    │  │  RandomForest   │  │  Gemini LLM   │  │   │
│  │  │  38-class model  │  │  Yield Engine   │  │  fallback     │  │   │
│  │  └──────────────────┘  └─────────────────┘  └───────────────┘  │   │
│  └─────────────────────────────────────────────────────────────────┘   │
│                                                                         │
│  ┌───────────────────────────────────────────────────────────────┐     │
│  │                  External Intelligence Bindings                │     │
│  │   OpenWeatherMap API          Agmarknet (data.gov.in API)      │     │
│  │   (Live weather per district) (Live mandi prices, Odisha)      │     │
│  │   [Mock fallback: always on]  [Mock fallback: always on]       │     │
│  └───────────────────────────────────────────────────────────────┘     │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## ⚡ Quickstart — Zero to Running in 3 Commands

```bash
# 1. Clone & enter
git clone <repo-url> && cd KrishimitraAI-main

# 2. Install backend dependencies
pip install -r backend/requirements.txt

# 3. Launch API server
uvicorn backend.app.main:app --reload --host 0.0.0.0 --port 8001
```

**API docs live at:** `http://localhost:8001/docs` (Swagger UI)

### Frontend (optional — for full UI)
```bash
cd frontend
npm install --legacy-peer-deps
# Windows:
$env:NODE_OPTIONS="--openssl-legacy-provider"; npm start
# Linux/Mac:
NODE_OPTIONS="--openssl-legacy-provider" npm start
```

### Environment Variables (optional — app works with mocks without them)
```bash
cp .env.example .env
# Edit .env:
OPENWEATHER_API_KEY=your_key    # For live weather (mock works without it)
AGMARKNET_API_KEY=your_key      # For live mandi prices (mock works without it)
GEMINI_API_KEY=your_key         # For AI chatbot (rule-based fallback without it)
```

---

## 🗂️ Project Structure

```
KrishimitraAI-main/
├── backend/
│   ├── app/
│   │   ├── main.py              ← FastAPI app + all endpoints
│   │   ├── chatbot.py           ← Gemini → BilingualBot → static fallback
│   │   └── config.py            ← Pydantic-settings v2 config
│   ├── ml/
│   │   ├── yield_prediction.py  ← CropYieldPredictor (RF + XGBoost)
│   │   ├── disease_detection.py ← ONNX vision + Q&A engine
│   │   ├── chatbot.py           ← BilingualChatbot (EN + Odia, offline)
│   │   └── models/
│   │       ├── crop_disease_model.onnx      ← 38-class EfficientNet
│   │       └── crop_disease_model.onnx.data
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── pages/               ← Dashboard, YieldPrediction, DiseaseDetection,
│       │                           MarketPrices, DistrictTracking, Chatbot
│       ├── components/Navbar.js
│       └── services/            ← API call utilities
├── data/
│   ├── raw/                     ← Training datasets
│   └── models/                  ← Trained model pickles (auto-generated)
└── README.md
```

---

## 🔌 API Endpoints Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/health` | Server health + model load status |
| `GET` | `/districts` | All 30 Odisha districts with coordinates |
| `GET` | `/districts/{id}/weather` | Live/mock weather for a district |
| `GET` | `/districts/{id}/soil` | Soil health parameters (N/P/K/pH) |
| `POST` | `/predict-yield` | Ensemble crop yield prediction (kg/ha) |
| `POST` | `/disease-detection/start` | Begin Q&A diagnosis session |
| `POST` | `/disease-detection/answer` | Submit answer, receive next question/diagnosis |
| `POST` | `/disease-detection/scan` | Upload image → ONNX vision scan |
| `GET` | `/market-prices` | Live Agmarknet mandi prices (filterable) |
| `GET` | `/pest-alerts` | District pest alerts with treatment advice |
| `GET` | `/government-schemes` | 5 central + state schemes (PMKSY, PMFBY, Kalia…) |
| `POST` | `/api/chat` | Bilingual chatbot (Gemini / local / static fallback) |

---

## 🛡️ Robustness & Resilience Design

| Component | Primary | Fallback |
|---|---|---|
| Weather data | OpenWeatherMap (live) | Realistic mock per district |
| Market prices | Agmarknet API (live) | 7-crop curated Odisha mock |
| Disease scan | ONNX EfficientNet (offline) | Structured mock diagnosis |
| Yield prediction | RF + XGBoost ensemble | Physics-based agronomic heuristic |
| AI Chatbot | Google Gemini | Rule-based BilingualChatbot → static |

> **Demo guarantee:** Every endpoint returns a valid, structured JSON response even with zero external connectivity. The app cannot crash mid-demo.

---

## 🌍 Coverage

- **30 Odisha Districts** — complete geo-coordinates, soil health data, pest intelligence
- **9 Crop Types** — Rice, Wheat, Maize, Pigeon Pea, Black Gram, Mustard, Sugarcane, Tomato, Brinjal
- **38 Disease Classes** — Apple to Tomato (PlantVillage taxonomy via ONNX model)
- **2 Languages** — English + Odia (script + transliteration)
- **5 Government Schemes** — PMKSY, SHC, PMFBY, Kalia Yojana, PM-KISAN

---

## 🧪 Testing & Verification

```bash
# Import smoke test
python -c "from backend.app.main import app; print('✅ Imports OK')"

# Run all endpoints with httpx
pip install httpx
python -c "
import httpx, json
BASE = 'http://localhost:8001'
for path in ['/health', '/districts', '/market-prices', '/pest-alerts', '/government-schemes']:
    r = httpx.get(BASE + path)
    print(f'{r.status_code} {path} — {list(r.json().keys())}')
"

# Swagger interactive test
open http://localhost:8001/docs
```

---

## 📦 Tech Stack

| Layer | Technology |
|---|---|
| **API Framework** | FastAPI 0.104 + Uvicorn (async ASGI) |
| **ML — Inference** | ONNX Runtime 1.16, Scikit-learn 1.3, XGBoost 2.0 |
| **ML — Training** | RandomForestRegressor + XGBRegressor with water-stress physics layer |
| **Vision Model** | EfficientNet-B0 (38-class PlantVillage) exported to ONNX |
| **Frontend** | React 18 + TailwindCSS + Lucide Icons |
| **NLP / Chatbot** | Google Gemini 1.5 Flash → BilingualChatbot (offline fallback) |
| **External APIs** | OpenWeatherMap v2.5, Agmarknet (data.gov.in) |
| **Config** | Pydantic-Settings v2 + python-dotenv |

---

<div align="center">

**Built with ❤️ for India's 140M farming families**

*Smart India Hackathon 2026 | Team KrishimitraAI*

</div>
