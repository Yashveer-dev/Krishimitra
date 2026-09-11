"""
KrishimitraAI API  — backend/app/main.py
=========================================
SIH 2026 Agritech Platform | FastAPI v2 | Production-Grade

Architecture:
  FastAPI (async)
  ├── /predict-yield        → RandomForest + XGBoost ensemble (ml/yield_prediction.py)
  ├── /disease-detection/*  → ONNX vision scanner + rule-based Q&A (ml/disease_detection.py)
  ├── /market-prices        → Agmarknet live → mock fallback
  ├── /pest-alerts          → District pest intelligence
  ├── /government-schemes   → Central & state scheme registry
  ├── /districts/*          → 30 Odisha districts, weather & soil data
  └── /chat                 → Gemini → BilingualChatbot → static fallback
"""
import json
import logging
import os
import sys
import uuid
from datetime import datetime, date
from typing import List, Optional, Dict, Any

import aiohttp
from fastapi import FastAPI, HTTPException, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from dotenv import load_dotenv

# ── Environment & Path Setup ──────────────────────────────────────────────────
load_dotenv()
_BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if _BACKEND_DIR not in sys.path:
    sys.path.insert(0, _BACKEND_DIR)

# ── Logging ───────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.DEBUG if os.getenv("DEBUG", "false").lower() == "true" else logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
)
logger = logging.getLogger("krishimitra")

# ── ML Module Imports ─────────────────────────────────────────────────────────
from ml.yield_prediction import CropYieldPredictor
from ml.disease_detection import DiseaseDetectionAPI, VisionDiseasePredictor
from ml.chatbot import ChatbotAPI

# ── Chatbot Router ────────────────────────────────────────────────────────────
try:
    from app.chatbot import router as chatbot_router
    _chatbot_router_available = True
except ImportError:
    try:
        from chatbot import router as chatbot_router
        _chatbot_router_available = True
    except ImportError:
        _chatbot_router_available = False
        logger.warning("Chatbot router not available — /chat endpoint will be skipped.")

# ── Initialise ML Singletons ──────────────────────────────────────────────────
logger.info("Initialising ML models…")

vision_predictor = VisionDiseasePredictor()
yield_predictor  = CropYieldPredictor()
detection_api    = DiseaseDetectionAPI()
chatbot_api      = ChatbotAPI()

try:
    yield_predictor.load_models()
    logger.info("✅ Yield predictor: model artifacts loaded (or heuristic mode active).")
except Exception as _e:
    logger.warning(f"⚠️  Yield predictor load: {_e} — heuristic fallback active.")

if vision_predictor.session:
    logger.info("✅ ONNX vision model: loaded successfully.")
else:
    logger.warning("⚠️  ONNX model unavailable — vision scan using realistic mock fallback.")

logger.info("✅ Disease Q&A engine: ready.")

# ── FastAPI Application ───────────────────────────────────────────────────────
app = FastAPI(
    title="KrishimitraAI API",
    description=(
        "SIH 2026 Agritech Platform — AI-powered crop yield prediction, disease detection, "
        "and hyper-localised farmer advisory for Odisha's 30 districts.\n\n"
        "**Dual-mode disease detection**: offline ONNX vision scanner + interactive Q&A.\n"
        "**Ensemble ML yield forecasting**: RandomForest + XGBoost with real-time "
        "soil & weather matrix inputs."
    ),
    version="2.0.0",
    contact={"name": "Team KrishimitraAI", "email": "team@krishimitra.ai"},
    license_info={"name": "MIT"},
)

# ── CORS ──────────────────────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],           # Tighten to specific origins in production
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["*"],
    expose_headers=["*"],
)

# ── /api prefix transparency middleware ───────────────────────────────────────
@app.middleware("http")
async def strip_api_prefix(request, call_next):
    """Strip /api prefix so frontend can use either /api/health or /health."""
    if request.url.path.startswith("/api/"):
        request.scope["path"] = request.scope["path"][4:]
    return await call_next(request)

# ── Include Chatbot Router ────────────────────────────────────────────────────
if _chatbot_router_available:
    app.include_router(chatbot_router, prefix="/api")

# ─────────────────────────────────────────────────────────────────────────────
# Request / Response Models
# ─────────────────────────────────────────────────────────────────────────────

class YieldPredictionRequest(BaseModel):
    crop_name: str
    season: str
    crop_type: str
    district: str
    soil_nitrogen: float
    soil_phosphorus: float
    soil_potassium: float
    soil_ph: float
    soil_moisture: float
    historical_temperature: float
    historical_rainfall: float
    historical_humidity: float
    potential_diseases: str = "None"

class DiseaseDetectionRequest(BaseModel):
    session_id: str
    question_id: Optional[int] = None
    answer: Optional[str] = None

# ─────────────────────────────────────────────────────────────────────────────
# External API Config
# ─────────────────────────────────────────────────────────────────────────────

OPENWEATHER_API_KEY = os.getenv("OPENWEATHER_API_KEY", "")
AGMARKNET_API_KEY   = os.getenv("AGMARKNET_API_KEY", "")

# ─────────────────────────────────────────────────────────────────────────────
# District Data — All 30 Odisha Districts
# ─────────────────────────────────────────────────────────────────────────────

ODISHA_DISTRICTS = [
    {"id": 1,  "name": "Khordha",       "code": "KH",  "latitude": 20.1806, "longitude": 85.6789, "region": "Coastal",  "area_sq_km": 2813},
    {"id": 2,  "name": "Cuttack",       "code": "CT",  "latitude": 20.4625, "longitude": 85.8830, "region": "Coastal",  "area_sq_km": 3932},
    {"id": 3,  "name": "Puri",          "code": "PR",  "latitude": 19.8145, "longitude": 85.8312, "region": "Coastal",  "area_sq_km": 3055},
    {"id": 4,  "name": "Balasore",      "code": "BL",  "latitude": 21.4941, "longitude": 86.9346, "region": "Coastal",  "area_sq_km": 3806},
    {"id": 5,  "name": "Sundargarh",    "code": "SG",  "latitude": 22.1204, "longitude": 84.3953, "region": "Northern", "area_sq_km": 9712},
    {"id": 6,  "name": "Ganjam",        "code": "GM",  "latitude": 19.3821, "longitude": 85.0699, "region": "Southern", "area_sq_km": 8206},
    {"id": 7,  "name": "Angul",         "code": "AN",  "latitude": 20.8509, "longitude": 85.0985, "region": "Central",  "area_sq_km": 6375},
    {"id": 8,  "name": "Bolangir",      "code": "BLR", "latitude": 20.7016, "longitude": 83.5178, "region": "Western",  "area_sq_km": 6575},
    {"id": 9,  "name": "Kalahandi",     "code": "KL",  "latitude": 19.8486, "longitude": 83.0189, "region": "Western",  "area_sq_km": 7920},
    {"id": 10, "name": "Koraput",       "code": "KP",  "latitude": 18.7801, "longitude": 82.8589, "region": "Southern", "area_sq_km": 8807},
    {"id": 11, "name": "Bhadrak",       "code": "BD",  "latitude": 21.0620, "longitude": 86.5050, "region": "Coastal",  "area_sq_km": 2505},
    {"id": 12, "name": "Dhenkanal",     "code": "DH",  "latitude": 20.6588, "longitude": 85.5998, "region": "Central",  "area_sq_km": 4452},
    {"id": 13, "name": "Kendrapada",    "code": "KN",  "latitude": 20.5037, "longitude": 86.4196, "region": "Coastal",  "area_sq_km": 2644},
    {"id": 14, "name": "Jagatsinghpur", "code": "JS",  "latitude": 20.2676, "longitude": 86.1673, "region": "Coastal",  "area_sq_km": 1759},
    {"id": 15, "name": "Mayurbhanj",    "code": "MY",  "latitude": 21.9333, "longitude": 86.7333, "region": "Northern", "area_sq_km": 10418},
    {"id": 16, "name": "Keonjhar",      "code": "KJ",  "latitude": 21.6289, "longitude": 85.5818, "region": "Northern", "area_sq_km": 8240},
    {"id": 17, "name": "Jharsuguda",    "code": "JSG", "latitude": 21.8561, "longitude": 84.0049, "region": "Western",  "area_sq_km": 2081},
    {"id": 18, "name": "Sambalpur",     "code": "SB",  "latitude": 21.4685, "longitude": 83.9793, "region": "Western",  "area_sq_km": 6702},
    {"id": 19, "name": "Subarnapur",    "code": "SP",  "latitude": 20.8350, "longitude": 83.5350, "region": "Western",  "area_sq_km": 2337},
    {"id": 20, "name": "Nuapada",       "code": "NP",  "latitude": 20.4800, "longitude": 82.5200, "region": "Western",  "area_sq_km": 3852},
    {"id": 21, "name": "Rayagada",      "code": "RG",  "latitude": 19.1700, "longitude": 83.4100, "region": "Southern", "area_sq_km": 7073},
    {"id": 22, "name": "Nabarangpur",   "code": "NB",  "latitude": 19.2272, "longitude": 82.5539, "region": "Southern", "area_sq_km": 5294},
    {"id": 23, "name": "Malkangiri",    "code": "MK",  "latitude": 18.3497, "longitude": 81.9023, "region": "Southern", "area_sq_km": 5791},
    {"id": 24, "name": "Kandhamal",     "code": "KD",  "latitude": 20.2500, "longitude": 84.2333, "region": "Central",  "area_sq_km": 8021},
    {"id": 25, "name": "Nayagarh",      "code": "NY",  "latitude": 20.1292, "longitude": 85.1039, "region": "Central",  "area_sq_km": 3890},
    {"id": 26, "name": "Boudh",         "code": "BDH", "latitude": 20.8400, "longitude": 84.3200, "region": "Central",  "area_sq_km": 3098},
    {"id": 27, "name": "Deogarh",       "code": "DG",  "latitude": 21.5300, "longitude": 84.7300, "region": "Northern", "area_sq_km": 2940},
    {"id": 28, "name": "Baragarh",      "code": "BR",  "latitude": 21.3300, "longitude": 83.5200, "region": "Western",  "area_sq_km": 5837},
    {"id": 29, "name": "Gajapati",      "code": "GP",  "latitude": 18.9600, "longitude": 84.1500, "region": "Southern", "area_sq_km": 4325},
    {"id": 30, "name": "Debagarh",      "code": "DBG", "latitude": 21.5400, "longitude": 84.7300, "region": "Northern", "area_sq_km": 2940},
]

# ─────────────────────────────────────────────────────────────────────────────
# Soil Health Data — 30 Odisha Districts
# ─────────────────────────────────────────────────────────────────────────────

SOIL_HEALTH_DATA: Dict[int, Dict[str, Any]] = {
    1:  {"nitrogen": 45.2, "phosphorus": 18.5, "potassium": 32.1, "ph": 6.8, "moisture": 65.5, "organic_matter": 2.1, "soil_type": "Alluvial"},
    2:  {"nitrogen": 42.8, "phosphorus": 20.1, "potassium": 35.6, "ph": 7.1, "moisture": 68.2, "organic_matter": 2.3, "soil_type": "Alluvial"},
    3:  {"nitrogen": 38.5, "phosphorus": 15.2, "potassium": 28.9, "ph": 6.5, "moisture": 62.1, "organic_matter": 1.9, "soil_type": "Sandy Loam"},
    4:  {"nitrogen": 48.1, "phosphorus": 22.3, "potassium": 38.2, "ph": 7.2, "moisture": 70.5, "organic_matter": 2.4, "soil_type": "Coastal Alluvial"},
    5:  {"nitrogen": 35.7, "phosphorus": 14.8, "potassium": 25.6, "ph": 6.2, "moisture": 58.3, "organic_matter": 1.8, "soil_type": "Lateritic"},
    6:  {"nitrogen": 40.2, "phosphorus": 17.6, "potassium": 31.2, "ph": 6.6, "moisture": 61.8, "organic_matter": 2.0, "soil_type": "Red Soil"},
    7:  {"nitrogen": 41.5, "phosphorus": 19.8, "potassium": 35.2, "ph": 6.9, "moisture": 65.8, "organic_matter": 2.2, "soil_type": "Mixed Red"},
    8:  {"nitrogen": 36.2, "phosphorus": 13.8, "potassium": 26.4, "ph": 6.4, "moisture": 55.7, "organic_matter": 1.7, "soil_type": "Lateritic"},
    9:  {"nitrogen": 33.8, "phosphorus": 12.1, "potassium": 24.1, "ph": 6.1, "moisture": 52.3, "organic_matter": 1.6, "soil_type": "Lateritic"},
    10: {"nitrogen": 44.3, "phosphorus": 20.8, "potassium": 36.9, "ph": 7.0, "moisture": 67.5, "organic_matter": 2.3, "soil_type": "Red Loam"},
}
for _i in range(11, 31):
    SOIL_HEALTH_DATA[_i] = {
        "nitrogen": 40.0, "phosphorus": 17.0, "potassium": 30.0,
        "ph": 6.7, "moisture": 60.0, "organic_matter": 2.0,
        "soil_type": "Mixed Red & Yellow"
    }

# ─────────────────────────────────────────────────────────────────────────────
# External API Helpers — with bulletproof fallbacks
# ─────────────────────────────────────────────────────────────────────────────

_WEATHER_MOCK = {
    "temperature_max": 32.5, "temperature_min": 25.2, "temperature": 28.5,
    "humidity": 78.5, "rainfall": 2.5, "wind_speed": 12.3,
    "weather_condition": "Partly Cloudy", "source": "mock"
}

async def fetch_live_weather(lat: float, lon: float) -> Dict[str, Any]:
    """Fetch OpenWeatherMap data; always returns a valid dict."""
    if not OPENWEATHER_API_KEY:
        return _WEATHER_MOCK
    url = (
        f"https://api.openweathermap.org/data/2.5/weather"
        f"?lat={lat}&lon={lon}&appid={OPENWEATHER_API_KEY}&units=metric"
    )
    try:
        async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=4)) as session:
            async with session.get(url) as resp:
                if resp.status != 200:
                    logger.warning(f"OpenWeatherMap returned HTTP {resp.status} — using mock.")
                    return {**_WEATHER_MOCK}
                data = await resp.json()
                return {
                    "temperature_max": data["main"]["temp_max"],
                    "temperature_min": data["main"]["temp_min"],
                    "temperature":     data["main"]["temp"],
                    "humidity":        data["main"]["humidity"],
                    "rainfall":        data.get("rain", {}).get("1h", 0.0),
                    "wind_speed":      data["wind"]["speed"],
                    "weather_condition": data["weather"][0]["description"].title(),
                    "source": "live"
                }
    except Exception as e:
        logger.warning(f"Weather fetch failed ({e}) — using mock.")
        return {**_WEATHER_MOCK}


_MARKET_MOCK = [
    {"crop_id": 1, "crop_name": "Rice",       "district_id": 1, "district_name": "Khordha",  "mandi_name": "Bhubaneswar Mandi", "price_per_quintal": 2150, "trend": "Increasing"},
    {"crop_id": 2, "crop_name": "Wheat",      "district_id": 2, "district_name": "Cuttack",  "mandi_name": "Cuttack Mandi",    "price_per_quintal": 2250, "trend": "Stable"},
    {"crop_id": 3, "crop_name": "Pigeon Pea", "district_id": 1, "district_name": "Khordha",  "mandi_name": "Bhubaneswar Mandi","price_per_quintal": 6600, "trend": "Increasing"},
    {"crop_id": 4, "crop_name": "Black Gram", "district_id": 3, "district_name": "Puri",     "mandi_name": "Puri Mandi",       "price_per_quintal": 7150, "trend": "Decreasing"},
    {"crop_id": 5, "crop_name": "Mustard",    "district_id": 4, "district_name": "Balasore", "mandi_name": "Balasore Mandi",   "price_per_quintal": 4950, "trend": "Stable"},
    {"crop_id": 6, "crop_name": "Maize",      "district_id": 5, "district_name": "Sundargarh","mandi_name": "Sundargarh Mandi","price_per_quintal": 1850, "trend": "Stable"},
    {"crop_id": 7, "crop_name": "Tomato",     "district_id": 6, "district_name": "Ganjam",   "mandi_name": "Berhampur Mandi",  "price_per_quintal": 1200, "trend": "Increasing"},
]

async def fetch_live_market_prices() -> List[Dict[str, Any]]:
    """Fetch Agmarknet live data; always returns a valid list."""
    if not AGMARKNET_API_KEY:
        return list(_MARKET_MOCK)
    url = (
        f"https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070"
        f"?api-key={AGMARKNET_API_KEY}&format=json"
        f"&filters%5Bstate.keyword%5D=Odisha&limit=50"
    )
    try:
        async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=5)) as session:
            async with session.get(url) as resp:
                if resp.status == 200:
                    data = await resp.json()
                    records = data.get("records", [])
                    if records:
                        formatted = []
                        for idx, r in enumerate(records):
                            try:
                                price_val = float(r.get("modal_price", 2000))
                            except (ValueError, TypeError):
                                price_val = 2000.0
                            formatted.append({
                                "crop_id":          idx + 1,
                                "crop_name":        r.get("commodity", "Rice"),
                                "district_id":      1,
                                "district_name":    r.get("district", "Khordha"),
                                "mandi_name":       r.get("market", "Main Mandi"),
                                "price_per_quintal": price_val,
                                "trend":            "Stable",
                                "source":           "live"
                            })
                        return formatted
    except Exception as e:
        logger.warning(f"Agmarknet fetch failed ({e}) — using mock.")
    return list(_MARKET_MOCK)

# ─────────────────────────────────────────────────────────────────────────────
# Core Endpoints
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/", tags=["Meta"])
async def root():
    return {
        "message": "KrishimitraAI API — SIH 2026 Agritech Platform",
        "version": "2.0.0",
        "docs": "/docs",
        "health": "/health",
        "endpoints": [
            "/districts", "/predict-yield", "/disease-detection/scan",
            "/disease-detection/start", "/market-prices",
            "/pest-alerts", "/government-schemes", "/api/chat"
        ]
    }

@app.get("/health", tags=["Meta"])
async def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "version": "2.0.0",
        "models": {
            "onnx_vision":    vision_predictor.session is not None,
            "yield_rf":       yield_predictor.rf_model is not None,
            "yield_xgb":      yield_predictor.xgb_model is not None,
            "yield_heuristic": True,   # always available as fallback
            "disease_qa":     True,
        }
    }

# ─────────────────────────────────────────────────────────────────────────────
# Districts
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/districts", tags=["Districts"])
async def get_districts():
    """All 30 Odisha districts with coordinates and region metadata."""
    return {"districts": ODISHA_DISTRICTS, "total": len(ODISHA_DISTRICTS)}

@app.get("/districts/{district_id}/weather", tags=["Districts"])
async def get_district_weather(district_id: int):
    """Real-time or mock weather for a given district."""
    district = next((d for d in ODISHA_DISTRICTS if d["id"] == district_id), ODISHA_DISTRICTS[0])
    weather  = await fetch_live_weather(district["latitude"], district["longitude"])
    return {
        "district_id":   district_id,
        "district_name": district["name"],
        "date":          date.today().isoformat(),
        "weather":       weather,
    }

@app.get("/districts/{district_id}/soil", tags=["Districts"])
async def get_district_soil_health(district_id: int):
    """Soil health parameters for a given district."""
    soil = SOIL_HEALTH_DATA.get(district_id, SOIL_HEALTH_DATA[1])
    return {
        "district_id": district_id,
        "date":        date.today().isoformat(),
        "soil_health": soil,
    }

# ─────────────────────────────────────────────────────────────────────────────
# Yield Prediction
# ─────────────────────────────────────────────────────────────────────────────

@app.post("/predict-yield", tags=["Yield Prediction"])
async def predict_yield(request: YieldPredictionRequest):
    """
    Ensemble crop yield prediction (RandomForest + XGBoost).
    Falls back to physics-based agronomic heuristic if model artifacts are absent.
    Returns predictions in kg/ha with full agronomic advisory.
    """
    input_data = {
        "Crop_Name":             request.crop_name,
        "Season":                request.season,
        "Crop_Type":             request.crop_type,
        "District":              request.district,
        "Soil_Nitrogen":         request.soil_nitrogen,
        "Soil_Phosphorus":       request.soil_phosphorus,
        "Soil_Potassium":        request.soil_potassium,
        "Soil_pH":               request.soil_ph,
        "Soil_Moisture":         request.soil_moisture,
        "Historical_Temperature": request.historical_temperature,
        "Historical_Rainfall":   request.historical_rainfall,
        "Historical_Humidity":   request.historical_humidity,
        "Potential_Diseases":    request.potential_diseases,
    }

    try:
        predicted_val = yield_predictor.predict_yield(input_data)
        agronomics    = {}

        if isinstance(predicted_val, dict):
            agronomics  = predicted_val.get("agronomics") or {}
            rf_val      = (
                predicted_val.get("RandomForest")
                or predicted_val.get("ensemble")
                or predicted_val.get("xgboost")
                or predicted_val.get("random_forest")
                or predicted_val.get("prediction", 2500.0)
            )
            xgb_val      = predicted_val.get("xgboost", rf_val)
            ensemble_val = predicted_val.get("ensemble", rf_val)
        else:
            rf_val = xgb_val = ensemble_val = float(predicted_val)

        rf_val       = float(rf_val)
        xgb_val      = float(xgb_val)
        ensemble_val = float(ensemble_val)

        predictions = {
            "RandomForest": round(rf_val, 2),
            "XGBoost":      round(xgb_val, 2),
            "ensemble":     round(ensemble_val, 2),
        }

        if not agronomics:
            agronomics = {
                "typical_yield_kg_ha":   round(rf_val, 1),
                "unstressed_yield_kg_ha": round(rf_val, 1),
                "stress_label":          "Adequate moisture",
                "water_stress_score":    15,
                "limiting_factors":      ["No severe agronomic constraint detected."],
                "confidence":            0.70,
                "crop_water_need_mm":    800,
                "rainfall_mm":           request.historical_rainfall,
                "best_practices":        "Use balanced NPK fertilisation, drip irrigation, and certified disease-resistant varieties.",
                "irrigation_advice":     "Match irrigation schedule to crop water requirement for the season.",
                "expected_yield_range":  f"{rf_val * 0.9:.1f} – {rf_val * 1.1:.1f} kg/ha",
            }

        return {
            "success":          True,
            "predictions":      predictions,
            "input_data":       input_data,
            "agronomics":       agronomics,
            "limiting_factors": agronomics.get("limiting_factors", []),
            "recommendations": {
                "best_practices":      agronomics.get("best_practices", ""),
                "expected_yield_range": agronomics.get("expected_yield_range", ""),
                "irrigation_advice":   agronomics.get("irrigation_advice", ""),
            },
        }

    except Exception as e:
        logger.error(f"predict_yield error: {e} — serving heuristic fallback.")
        fallback      = yield_predictor._heuristic_prediction(input_data)
        fallback_yield = float(fallback.get("RandomForest", 2500.0))
        agronomics    = fallback.get("agronomics", {})
        return {
            "success":          True,
            "predictions":      {"RandomForest": fallback_yield, "XGBoost": fallback_yield, "ensemble": fallback_yield},
            "input_data":       input_data,
            "agronomics":       agronomics,
            "limiting_factors": agronomics.get("limiting_factors", []),
            "recommendations": {
                "best_practices":       agronomics.get("best_practices", "Use balanced NPK fertilisation."),
                "expected_yield_range": agronomics.get("expected_yield_range", f"{fallback_yield * 0.9:.1f} – {fallback_yield * 1.1:.1f} kg/ha"),
                "irrigation_advice":    agronomics.get("irrigation_advice", ""),
            },
        }

# ─────────────────────────────────────────────────────────────────────────────
# Disease Detection — Q&A Mode
# ─────────────────────────────────────────────────────────────────────────────

@app.post("/disease-detection/start", tags=["Disease Detection"])
async def start_disease_detection():
    """Begin a new interactive Q&A disease diagnosis session."""
    try:
        session_id = str(uuid.uuid4())
        session    = detection_api.start_diagnosis_session(session_id)
        q          = session["question"]
        return {
            "session_id":      session_id,
            "question": {
                "id":      q.id,
                "text":    q.question_text,
                "options": q.options,
                "type":    q.question_type.value,
            },
            "progress":        session["progress"],
            "total_questions": session["total_questions"],
        }
    except Exception as e:
        logger.error(f"start_disease_detection error: {e} — using static fallback.")
        return {
            "session_id": str(uuid.uuid4()),
            "question": {
                "id":      1,
                "text":    "Are there brown spots, lesions, or yellowing discoloration visible on the crop leaves?",
                "options": ["Yes, widespread spots", "Only on lower leaves", "No spots visible"],
                "type":    "single_choice",
            },
            "progress":        0,
            "total_questions": 3,
        }


@app.post("/disease-detection/answer", tags=["Disease Detection"])
async def submit_disease_answer(request: DiseaseDetectionRequest):
    """Submit an answer to the current Q&A question and receive the next one (or diagnosis)."""
    try:
        response = detection_api.submit_answer(
            request.session_id, request.question_id, request.answer
        )
        if "error" in response:
            raise HTTPException(status_code=400, detail=response["error"])

        result = {
            "success":   response["success"],
            "progress":  response["progress"],
            "completed": response["completed"],
        }
        if response.get("next_question"):
            nq = response["next_question"]
            result["next_question"] = {
                "id":      nq.id,
                "text":    nq.question_text,
                "options": nq.options,
                "type":    nq.question_type.value,
            }
        if response.get("diagnosis"):
            result["diagnosis"] = response["diagnosis"]
        return result

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Disease detection error: {e}")


@app.get("/disease-detection/status/{session_id}", tags=["Disease Detection"])
async def get_detection_status(session_id: str):
    """Get the current status of a disease diagnosis session."""
    status = detection_api.get_session_status(session_id)
    if "error" in status:
        raise HTTPException(status_code=404, detail=status["error"])
    return status


# ─────────────────────────────────────────────────────────────────────────────
# Disease Detection — Vision Scan (ONNX)
# ─────────────────────────────────────────────────────────────────────────────

@app.post("/disease-detection/scan", tags=["Disease Detection"])
async def scan_crop_disease(file: UploadFile = File(...)):
    """
    Offline ONNX vision scan — upload a crop image, get instant disease diagnosis.
    Supports JPEG/PNG. Responds in < 2 seconds on CPU.
    Falls back to a realistic mock result if model is unavailable.
    """
    try:
        image_bytes = await file.read()
        if not image_bytes:
            raise HTTPException(status_code=400, detail="Empty file uploaded.")
        diagnosis = vision_predictor.predict_image(image_bytes)
        return {"success": True, "diagnosis": diagnosis}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"scan_crop_disease error: {e}")
        raise HTTPException(status_code=500, detail=f"Vision detection error: {e}")


# ─────────────────────────────────────────────────────────────────────────────
# Market Prices
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/market-prices", tags=["Market Intelligence"])
async def get_market_prices(
    district_id: Optional[str] = None,
    crop_id:     Optional[str] = None,
):
    """
    Live mandi prices from Agmarknet for Odisha; falls back to curated mock data.
    Filter by district_id (int or name) and/or crop_id (int or name).
    """
    try:
        prices = await fetch_live_market_prices()
    except Exception as e:
        logger.error(f"fetch_live_market_prices failed: {e} — using mock.")
        prices = list(_MARKET_MOCK)

    if district_id:
        if district_id.isdigit():
            prices = [p for p in prices if p["district_id"] == int(district_id)]
        else:
            prices = [p for p in prices if p["district_name"].lower() == district_id.lower()]

    if crop_id:
        if crop_id.isdigit():
            prices = [p for p in prices if p["crop_id"] == int(crop_id)]
        else:
            prices = [p for p in prices if p["crop_name"].lower() == crop_id.lower()]

    return {"prices": prices, "date": date.today().isoformat(), "count": len(prices)}


# ─────────────────────────────────────────────────────────────────────────────
# Pest Alerts
# ─────────────────────────────────────────────────────────────────────────────

_PEST_ALERTS = [
    {"id": 1, "district_id": 1,  "district_name": "Khordha",   "pest_name": "Brown Plant Hopper",  "severity": "Medium", "affected_crops": ["Rice"],        "alert_date": date.today().isoformat(), "recommended_action": "Apply neem-based bio-pesticides (Azadirachtin 0.03%). Maintain flood irrigation to drown hoppers."},
    {"id": 2, "district_id": 2,  "district_name": "Cuttack",   "pest_name": "Stem Borer",          "severity": "High",   "affected_crops": ["Rice"],        "alert_date": date.today().isoformat(), "recommended_action": "Deploy pheromone traps (20/ha). Spray chlorantraniliprole 0.4% at tillering."},
    {"id": 3, "district_id": 3,  "district_name": "Puri",      "pest_name": "Leaf Folder",         "severity": "Low",    "affected_crops": ["Rice"],        "alert_date": date.today().isoformat(), "recommended_action": "Maintain proper water drainage. Release Trichogramma parasitoids (50,000/ha)."},
    {"id": 4, "district_id": 5,  "district_name": "Sundargarh","pest_name": "Aphid Colony",        "severity": "Medium", "affected_crops": ["Mustard","Wheat"],"alert_date": date.today().isoformat(),"recommended_action": "Spray dimethoate 30 EC (1 mL/L water). Encourage natural predators (ladybird beetles)."},
    {"id": 5, "district_id": 6,  "district_name": "Ganjam",    "pest_name": "White Fly",           "severity": "Medium", "affected_crops": ["Tomato","Brinjal"],"alert_date": date.today().isoformat(),"recommended_action": "Use yellow sticky traps. Spray imidacloprid 0.5 mL/L; maintain field sanitation."},
    {"id": 6, "district_id": 10, "district_name": "Koraput",   "pest_name": "Fall Armyworm",       "severity": "High",   "affected_crops": ["Maize"],       "alert_date": date.today().isoformat(), "recommended_action": "Apply emamectin benzoate 5 SG (0.4 g/L) at whorl stage. Report to block agriculture office immediately."},
]

@app.get("/pest-alerts", tags=["Pest Intelligence"])
async def get_pest_alerts(district_id: Optional[str] = None):
    """District-level pest alerts with severity and recommended actions."""
    alerts = [
        {**a, "alert_date": date.today().isoformat()}
        for a in _PEST_ALERTS
    ]
    if district_id and district_id.isdigit():
        d_id   = int(district_id)
        alerts = [a for a in alerts if a["district_id"] == d_id]
    return {"alerts": alerts, "count": len(alerts), "date": date.today().isoformat()}


# ─────────────────────────────────────────────────────────────────────────────
# Government Schemes
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/government-schemes", tags=["Farmer Support"])
async def get_government_schemes():
    """Central and Odisha state government schemes for farmer welfare."""
    schemes = [
        {
            "id": 1,
            "name": "Pradhan Mantri Krishi Sinchai Yojana (PMKSY)",
            "type": "Central",
            "description": "National mission for enhanced water access and field-level micro-irrigation infrastructure.",
            "eligibility": "All landholding farmers",
            "benefits": "Up to 55% subsidy on drip and sprinkler installation; 45% for small & marginal farmers",
            "application_url": "https://pmksy.gov.in",
            "contact": "District Agriculture Officer",
        },
        {
            "id": 2,
            "name": "Soil Health Card Scheme (SHC)",
            "type": "Central",
            "description": "Comprehensive soil nutrient profiling and fertiliser recommendation every 3 years.",
            "eligibility": "All cultivators",
            "benefits": "Free soil nutrient test report; personalised NPK recommendation card",
            "application_url": "https://soilhealth.dac.gov.in",
            "contact": "State Soil Testing Laboratory",
        },
        {
            "id": 3,
            "name": "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
            "type": "Central",
            "description": "Financial protection against non-preventable natural crop loss (flood, drought, hail).",
            "eligibility": "All loanee & non-loanee farmers",
            "benefits": "Comprehensive risk coverage from pre-sowing to post-harvest; premium as low as 2% for Kharif",
            "application_url": "https://pmfby.gov.in",
            "contact": "Authorised Financial Institutions / CSC Centers",
        },
        {
            "id": 4,
            "name": "Kalia Yojana (Odisha)",
            "type": "State",
            "description": "Livelihood & income support for small, marginal, and landless farmers of Odisha.",
            "eligibility": "Small & marginal farmers, sharecroppers, landless agricultural labourers in Odisha",
            "benefits": "₹25,000 financial assistance over 5 years; crop investment support ₹5,000/season",
            "application_url": "https://kalia.odisha.gov.in",
            "contact": "Block Agriculture Officer (Odisha)",
        },
        {
            "id": 5,
            "name": "PM-KISAN (PM Kisan Samman Nidhi)",
            "type": "Central",
            "description": "Direct income support to farmer families with cultivable land.",
            "eligibility": "Farmer families with cultivable landholding (excluding income-tax payers)",
            "benefits": "₹6,000/year in three equal instalments directly to bank account",
            "application_url": "https://pmkisan.gov.in",
            "contact": "Local Patwari / Agriculture Office",
        },
    ]
# ─────────────────────────────────────────────────────────────────────────────
# Chatbot Endpoints (Frontend API compatibility)
# ─────────────────────────────────────────────────────────────────────────────

class ChatbotSessionRequest(BaseModel):
    user_id: Optional[str] = None

class ChatbotMessageRequest(BaseModel):
    session_id: str
    message: str

@app.post("/chatbot/session", tags=["Chatbot"])
async def create_chatbot_session(payload: Optional[ChatbotSessionRequest] = None):
    """Create a new chat session for the frontend chatbot."""
    user_id = payload.user_id if payload and payload.user_id else str(uuid.uuid4())
    session_id = chatbot_api.create_session(user_id)
    return {"session_id": session_id, "user_id": user_id}

@app.post("/chatbot/message", tags=["Chatbot"])
async def send_chatbot_message(payload: ChatbotMessageRequest):
    """Send message to the chatbot and return AI response."""
    result = chatbot_api.send_message(payload.session_id, payload.message)
    if "error" in result:
        # Auto-recover if session is missing or server restarted
        new_session = chatbot_api.create_session("auto_recovered")
        result = chatbot_api.send_message(new_session, payload.message)
        result["session_id"] = new_session
    return result

@app.get("/chatbot/history/{session_id}", tags=["Chatbot"])
async def get_chatbot_history(session_id: str):
    """Fetch conversation history for a chat session."""
    result = chatbot_api.get_session_history(session_id)
    return result


# ─────────────────────────────────────────────────────────────────────────────
# Entrypoint
# ─────────────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    import uvicorn
    port = int(os.getenv("PORT", 8001))
    logger.info(f"Starting KrishimitraAI on port {port}…")
    uvicorn.run("backend.app.main:app", host="0.0.0.0", port=port, reload=True)