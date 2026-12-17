# Krishimitra — Pan-India Crop Health & Farmer Advisory Portal

[![CI & Deploy Pages](https://github.com/Yashveer-dev/Krishimitra/actions/workflows/ci.yml/badge.svg)](https://github.com/Yashveer-dev/Krishimitra/actions/workflows/ci.yml)
**Live Application:** [https://yashveer-dev.github.io/Krishimitra/](https://yashveer-dev.github.io/Krishimitra/)

A full-stack agricultural advisory web application (`FastAPI` + `ONNX Runtime` + `React`) built for Indian farmers across **all 28 States (74 indexed agricultural districts)**, combining local CPU plant disease classification, water-stress-bounded yield & mandi revenue estimation (Acres / Hectares / Bigha), 1-tap GPS nearest-district location, live zero-key 5-day Open-Meteo weather, and a **12-language Indian agricultural chatbot** with voice input and read-aloud support.

---

## Core Modules

1. **Local ONNX Plant Disease Detection (`backend/ml/disease_detection.py`):**
   - Runs an exported `EfficientNet-B0` model (`crop_disease_model.onnx`, 38 plant disease classes) on `CPUExecutionProvider` with `ORT_ENABLE_ALL` graph optimizations (**`~21 ms p50 / ~27 ms p95`** local CPU inference, profiled per request as `inference_ms`).
   - **Safety Confidence Gate (`< 55%`):** Flags blurry or ambiguous leaf photos (`low_confidence_warning: true`) and redirects to a 5-step offline symptom Q&A or local Krishi Vigyan Kendra (KVK) instead of auto-prescribing chemical sprays.
2. **12-Language Indian Agricultural Chatbot (`backend/ml/multilingual_chatbot.py` + `backend/locales/indian_languages.json`):**
   - Supports **English, Hindi (हिन्दी), Odia (ଓଡ଼ିଆ), Telugu (తెలుగు), Tamil (தமிழ்), Bengali (বাংলা), Marathi (मराठी), Gujarati (ગુજરાતી), Punjabi (ਪੰਜਾਬੀ), Kannada (ಕನ್ನಡ), Malayalam (മലയാളം), and Assamese (অসমীয়া)**.
   - Auto-detects Indic Unicode script ranges or uses the selected UI language, grounds responses in the farmer's **State + District + Crop + Live Weather + Soil NPK**, uses **Gemini 2.5 Flash** when `GEMINI_API_KEY` is set, and falls back offline to localized JSON templates.
   - Includes browser **Speech-to-Text (`SpeechRecognition`)** mic input and **Text-to-Speech (`speechSynthesis`)** audio playback in `frontend/src/pages/Chatbot.js`.
3. **Pan-India Geography, Live Weather & Schemes (`backend/app/india_agri_data.py`):**
   - Indexes **66 agricultural districts across Indian states** (including all 30 Odisha districts plus major hubs in UP, AP, Punjab, Haryana, Maharashtra, MP, Gujarat, Rajasthan, Tamil Nadu, Karnataka, Telangana, West Bengal, Bihar, Kerala, and Assam) with agro-climatic soil baselines.
   - Pulls live district weather via **Open-Meteo** (zero API key required, 15-minute TTL cache) and serves Central (`PM-KISAN`, `PMFBY`, `PMKSY`, `Soil Health Card`, `e-NAM`) + State farmer welfare schemes.
4. **Agronomic Crop Yield Estimator (`backend/ml/yield_prediction.py`):**
   - Combines `XGBoost` + `RandomForest` regression with seasonal crop water-requirement (`CROP_WATER_NEED_MM`) and pH/nutrient bounds so drought inputs reflect realistic yield penalties.

---

## Quickstart

### 1. Backend (`FastAPI` on Port 8001)
```bash
cd backend
python -m venv venv
# Windows: .\venv\Scripts\activate  |  macOS/Linux: source venv/bin/activate
pip install -r requirements.txt

# Run automated pytest suite
python -m pytest tests/ -v

# Start API server
uvicorn app.main:app --host 0.0.0.0 --port 8001
```

### 2. Frontend (`React` on Port 3000)
```bash
cd frontend
npm install --legacy-peer-deps
npm start
```

### 3. Docker (Single-Container API, Port 7860)
```bash
docker build -t krishimitra-api .
docker run -p 7860:7860 krishimitra-api
```

---

## Key API Endpoints

| Method | Path | Description |
| :--- | :--- | :--- |
| `GET` | `/health` | Model readiness (`onnx_vision`), state/district counts, and supported language codes |
| `GET` | `/states` | All 28 Indian States with primary language codes |
| `GET` | `/districts?state=...` | Pan-India agricultural districts (optional filter by state name or code) |
| `GET` | `/districts/{id}/weather` | Live Open-Meteo district weather (15-min TTL cache + fallback) |
| `GET` | `/districts/{id}/soil` | District agro-climatic NPK, pH, moisture, and soil type |
| `POST` | `/disease-detection/scan` | Multipart leaf image upload (`<= 5 MB`) → ONNX diagnosis + `inference_ms` + safety gate |
| `POST` | `/predict-yield` | Validated soil & weather payload → ensemble yield forecast (`kg/ha`) + agronomic constraints |
| `GET` | `/government-schemes?state=...` | Central + State agricultural subsidy & insurance schemes |
| `POST` | `/chatbot/message` *(or `/api/chat`)* | 12-language grounded farmer advisory with Indic script auto-detection |
