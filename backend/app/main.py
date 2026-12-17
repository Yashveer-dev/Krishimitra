"""
KrishimitraAI API — Pan-India Agritech & Multilingual Advisory Backend
======================================================================
- Pan-India Geography: All 28 States + 66 agricultural districts (incl. all 30 Odisha districts)
- Live Weather: Zero-key Open-Meteo real-time meteorology with 15-min TTL cache + offline fallback
- Vision Scanner: Local CPU ONNX Runtime (EfficientNet-B0, 38 classes) with confidence safety gate & ms profiling
- Yield Forecasting: XGBoost + Random Forest ensemble bounded by crop water-stress physics
- Multilingual Chatbot: 12 Indian languages (Unicode script auto-detect + Gemini 2.5 Flash + offline Indic locales)
"""
import asyncio
from datetime import date, datetime
import io
import logging
import os
import sys
import time
import uuid
from typing import Any, Dict, List, Optional

import aiohttp
from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, Query, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError
from pydantic import BaseModel, Field

load_dotenv()
_BACKEND_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
if _BACKEND_DIR not in sys.path:
    sys.path.insert(0, _BACKEND_DIR)

logging.basicConfig(
    level=logging.DEBUG if os.getenv("DEBUG", "false").lower() == "true" else logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s — %(message)s",
)
logger = logging.getLogger("krishimitra")

from app.india_agri_data import (
    ALL_INDIA_DISTRICTS,
    GOVERNMENT_SCHEMES,
    INDIA_STATES,
    MANDI_BENCHMARKS,
    filter_districts,
    get_pest_alerts as build_pest_alerts,
    get_soil_for_district,
)
from ml.disease_detection import DiseaseDetectionAPI, VisionDiseasePredictor
from ml.multilingual_chatbot import PanIndiaMultilingualChatbot, SUPPORTED_LANGUAGES
from ml.yield_prediction import CropYieldPredictor

MAX_UPLOAD_BYTES = 5 * 1024 * 1024  # 5 MB safety cap
WEATHER_CACHE_TTL_SECONDS = 900     # 15 minutes

vision_predictor = VisionDiseasePredictor()
yield_predictor = CropYieldPredictor()
detection_api = DiseaseDetectionAPI()
multilingual_chatbot = PanIndiaMultilingualChatbot()

try:
    yield_predictor.load_models()
    logger.info("Yield predictor initialized.")
except Exception as _e:
    logger.warning("Yield predictor fallback mode active: %s", _e)

app = FastAPI(
    title="KrishimitraAI — Pan-India Agritech & Multilingual Advisory API",
    description=(
        "Pan-India agricultural intelligence backend providing local ONNX plant disease detection, "
        "ensemble crop yield estimation, Open-Meteo district weather, mandi prices, government schemes, "
        "and a 12-language Indian agricultural chatbot."
    ),
    version="3.0.0",
)

_raw_origins = os.getenv("ALLOWED_ORIGINS", "*").strip()
_origin_list = [o.strip() for o in _raw_origins.split(",") if o.strip()]
_is_wildcard = _origin_list == ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"] if _is_wildcard else _origin_list,
    allow_credentials=not _is_wildcard,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.middleware("http")
async def strip_api_prefix(request, call_next):
    """Allow clients to call either /api/<route> or /<route> interchangeably."""
    path = request.scope.get("path", "")
    if path == "/api":
        request.scope["path"] = "/"
    elif path.startswith("/api/"):
        request.scope["path"] = path[4:]
    return await call_next(request)


# ─────────────────────────────────────────────────────────────────────────────
# Request Schemas
# ─────────────────────────────────────────────────────────────────────────────

class YieldPredictionRequest(BaseModel):
    crop_name: str = Field(..., min_length=2, max_length=60)
    season: str = Field(..., min_length=2, max_length=40)
    crop_type: str = Field(default="Cereal", max_length=40)
    district: str = Field(..., min_length=2, max_length=80)
    state: Optional[str] = Field(default=None, max_length=80)
    soil_nitrogen: float = Field(..., ge=0.0, le=600.0)
    soil_phosphorus: float = Field(..., ge=0.0, le=400.0)
    soil_potassium: float = Field(..., ge=0.0, le=600.0)
    soil_ph: float = Field(..., ge=3.0, le=10.5)
    soil_moisture: float = Field(..., ge=0.0, le=100.0)
    historical_temperature: float = Field(..., ge=-10.0, le=55.0)
    historical_rainfall: float = Field(..., ge=0.0, le=5000.0)
    historical_humidity: float = Field(..., ge=0.0, le=100.0)
    potential_diseases: str = Field(default="None", max_length=120)


class DiseaseDetectionRequest(BaseModel):
    session_id: str
    question_id: Optional[int] = None
    answer: Optional[str] = None


class ChatbotSessionRequest(BaseModel):
    user_id: Optional[str] = None
    language: Optional[str] = Field(default="en", max_length=10)


class ChatbotMessageRequest(BaseModel):
    session_id: Optional[str] = None
    message: str = Field(..., min_length=1, max_length=1500)
    language: Optional[str] = Field(default=None, max_length=10)
    district: Optional[str] = Field(default="Khordha", max_length=80)
    state: Optional[str] = Field(default=None, max_length=80)
    crop: Optional[str] = Field(default="Rice", max_length=60)


# ─────────────────────────────────────────────────────────────────────────────
# Weather & Market Helpers (Zero-Key Open-Meteo + Agmarknet)
# ─────────────────────────────────────────────────────────────────────────────

_WEATHER_CACHE: Dict[str, Dict[str, Any]] = {}
_WEATHER_FALLBACK = {
    "temperature_max": 31.5,
    "temperature_min": 23.8,
    "temperature": 27.6,
    "humidity": 72.0,
    "rainfall": 1.2,
    "wind_speed": 10.5,
    "weather_condition": "Partly Cloudy",
    "source": "fallback",
}

_WMO_CODES = {
    0: "Clear Sky", 1: "Mainly Clear", 2: "Partly Cloudy", 3: "Overcast",
    45: "Foggy", 51: "Light Drizzle", 61: "Light Rain", 63: "Moderate Rain",
    65: "Heavy Rain", 80: "Rain Showers", 95: "Thunderstorm",
}


async def fetch_live_weather(lat: float, lon: float) -> Dict[str, Any]:
    cache_key = f"{lat:.2f},{lon:.2f}"
    now = time.time()
    cached = _WEATHER_CACHE.get(cache_key)
    if cached and (now - cached["ts"]) < WEATHER_CACHE_TTL_SECONDS:
        return cached["data"]

    url = (
        f"https://api.open-meteo.com/v1/forecast"
        f"?latitude={lat}&longitude={lon}"
        f"&current=temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,weather_code"
        f"&daily=temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=1"
    )
    try:
        async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=4)) as session:
            async with session.get(url) as resp:
                if resp.status == 200:
                    data = await resp.json()
                    cur = data.get("current", {})
                    daily = data.get("daily", {})
                    t_cur = float(cur.get("temperature_2m", 28.0))
                    t_max = float((daily.get("temperature_2m_max") or [t_cur + 3.0])[0])
                    t_min = float((daily.get("temperature_2m_min") or [t_cur - 3.0])[0])
                    w_code = int(cur.get("weather_code", 2))
                    result = {
                        "temperature_max": round(t_max, 1),
                        "temperature_min": round(t_min, 1),
                        "temperature": round(t_cur, 1),
                        "humidity": round(float(cur.get("relative_humidity_2m", 70.0)), 1),
                        "rainfall": round(float(cur.get("precipitation", 0.0)), 1),
                        "wind_speed": round(float(cur.get("wind_speed_10m", 9.0)), 1),
                        "weather_condition": _WMO_CODES.get(w_code, "Partly Cloudy"),
                        "source": "open-meteo-live",
                    }
                    _WEATHER_CACHE[cache_key] = {"ts": now, "data": result}
                    return result
    except Exception as exc:
        logger.debug("Open-Meteo weather fallback for (%s, %s): %s", lat, lon, exc)

    return dict(_WEATHER_FALLBACK)


AGMARKNET_API_KEY = os.getenv("AGMARKNET_API_KEY", "").strip()


async def fetch_live_market_prices(state: Optional[str] = None) -> List[Dict[str, Any]]:
    if AGMARKNET_API_KEY:
        state_filter = f"&filters%5Bstate.keyword%5D={state}" if state else ""
        url = (
            f"https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070"
            f"?api-key={AGMARKNET_API_KEY}&format=json{state_filter}&limit=50"
        )
        try:
            async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=5)) as session:
                async with session.get(url) as resp:
                    if resp.status == 200:
                        records = (await resp.json()).get("records", [])
                        if records:
                            return [
                                {
                                    "crop_id": idx + 1,
                                    "crop_name": r.get("commodity", "Rice"),
                                    "state": r.get("state", state or "India"),
                                    "district_id": 1,
                                    "district_name": r.get("district", ""),
                                    "mandi_name": r.get("market", "APMC Mandi"),
                                    "price_per_quintal": float(r.get("modal_price") or 2200),
                                    "trend": "Stable",
                                    "source": "agmarknet-live",
                                }
                                for idx, r in enumerate(records)
                            ]
        except Exception as exc:
            logger.warning("Agmarknet API unavailable (%s); returning benchmark mandi table.", exc)

    items = list(MANDI_BENCHMARKS)
    if state:
        q = state.strip().lower()
        items = [p for p in items if p["state"].lower() == q]
    return items


# ─────────────────────────────────────────────────────────────────────────────
# Meta & Geography Endpoints
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/", tags=["Meta"])
async def root():
    return {
        "message": "KrishimitraAI — Pan-India Agritech & 12-Language Advisory API",
        "version": app.version,
        "states_supported": len(INDIA_STATES),
        "districts_indexed": len(ALL_INDIA_DISTRICTS),
        "languages_supported": len(SUPPORTED_LANGUAGES),
        "docs": "/docs",
        "health": "/health",
    }


@app.get("/health", tags=["Meta"])
async def health_check():
    return {
        "status": "healthy",
        "timestamp": datetime.now().isoformat(),
        "version": app.version,
        "coverage": {
            "states": len(INDIA_STATES),
            "districts": len(ALL_INDIA_DISTRICTS),
            "languages": [lang["code"] for lang in SUPPORTED_LANGUAGES],
        },
        "models": {
            "onnx_vision": vision_predictor.session is not None,
            "yield_rf": yield_predictor.rf_model is not None,
            "yield_xgb": yield_predictor.xgb_model is not None,
            "yield_heuristic": True,
            "disease_qa": True,
        },
    }


@app.get("/states", tags=["Geography"])
async def list_states():
    return {"states": INDIA_STATES, "total": len(INDIA_STATES)}


@app.get("/districts", tags=["Geography"])
async def get_districts(state: Optional[str] = Query(default=None)):
    districts = filter_districts(state)
    return {
        "districts": districts,
        "total": len(districts),
        "states_available": INDIA_STATES,
    }


def _resolve_district(district_id: int) -> Dict[str, Any]:
    found = next((d for d in ALL_INDIA_DISTRICTS if d["id"] == district_id), None)
    if not found:
        raise HTTPException(status_code=404, detail=f"District ID {district_id} not found.")
    return found


@app.get("/districts/{district_id}/weather", tags=["Geography"])
async def get_district_weather(district_id: int):
    district = _resolve_district(district_id)
    weather = await fetch_live_weather(district["latitude"], district["longitude"])
    return {
        "district_id": district_id,
        "district_name": district["name"],
        "state": district["state"],
        "date": date.today().isoformat(),
        "weather": weather,
    }


@app.get("/districts/{district_id}/soil", tags=["Geography"])
async def get_district_soil_health(district_id: int):
    district = _resolve_district(district_id)
    soil = get_soil_for_district(district_id)
    return {
        "district_id": district_id,
        "district_name": district["name"],
        "state": district["state"],
        "date": date.today().isoformat(),
        "soil_health": soil,
    }


# ─────────────────────────────────────────────────────────────────────────────
# Yield Prediction (Offloaded to Worker Thread)
# ─────────────────────────────────────────────────────────────────────────────

def _run_yield_prediction_sync(input_data: Dict[str, Any], rainfall_mm: float) -> Dict[str, Any]:
    try:
        predicted_val = yield_predictor.predict_yield(input_data)
        agronomics: Dict[str, Any] = {}
        if isinstance(predicted_val, dict):
            agronomics = predicted_val.get("agronomics") or {}
            rf_val = (
                predicted_val.get("RandomForest")
                or predicted_val.get("ensemble")
                or predicted_val.get("xgboost")
                or predicted_val.get("random_forest")
                or predicted_val.get("prediction", 2500.0)
            )
            xgb_val = predicted_val.get("xgboost", rf_val)
            ensemble_val = predicted_val.get("ensemble", rf_val)
        else:
            rf_val = xgb_val = ensemble_val = float(predicted_val)

        rf_val, xgb_val, ensemble_val = float(rf_val), float(xgb_val), float(ensemble_val)
        predictions = {
            "RandomForest": round(rf_val, 2),
            "XGBoost": round(xgb_val, 2),
            "ensemble": round(ensemble_val, 2),
        }
        if not agronomics:
            agronomics = {
                "typical_yield_kg_ha": round(ensemble_val, 1),
                "unstressed_yield_kg_ha": round(ensemble_val, 1),
                "stress_label": "Balanced moisture",
                "water_stress_score": 15,
                "limiting_factors": ["No severe agronomic constraint detected."],
                "confidence": 0.75,
                "crop_water_need_mm": 800,
                "rainfall_mm": rainfall_mm,
                "best_practices": "Apply split NPK doses based on Soil Health Card and use certified seeds.",
                "irrigation_advice": "Align irrigation schedule with critical crop growth stages.",
                "expected_yield_range": f"{ensemble_val * 0.9:.1f} – {ensemble_val * 1.1:.1f} kg/ha",
            }
        return {
            "success": True,
            "predictions": predictions,
            "input_data": input_data,
            "agronomics": agronomics,
            "limiting_factors": agronomics.get("limiting_factors", []),
            "recommendations": {
                "best_practices": agronomics.get("best_practices", ""),
                "expected_yield_range": agronomics.get("expected_yield_range", ""),
                "irrigation_advice": agronomics.get("irrigation_advice", ""),
            },
        }
    except Exception as exc:
        logger.warning("Yield model fallback triggered: %s", exc)
        fallback = yield_predictor._heuristic_prediction(input_data)
        fy = float(fallback.get("RandomForest", 2500.0))
        agr = fallback.get("agronomics", {})
        return {
            "success": True,
            "predictions": {"RandomForest": fy, "XGBoost": fy, "ensemble": fy},
            "input_data": input_data,
            "agronomics": agr,
            "limiting_factors": agr.get("limiting_factors", []),
            "recommendations": {
                "best_practices": agr.get("best_practices", "Use balanced NPK fertilisation."),
                "expected_yield_range": agr.get("expected_yield_range", f"{fy * 0.9:.1f} – {fy * 1.1:.1f} kg/ha"),
                "irrigation_advice": agr.get("irrigation_advice", ""),
            },
        }


@app.post("/predict-yield", tags=["Yield Prediction"])
async def predict_yield(request: YieldPredictionRequest):
    input_data = {
        "Crop_Name": request.crop_name,
        "Season": request.season,
        "Crop_Type": request.crop_type,
        "District": request.district,
        "Soil_Nitrogen": request.soil_nitrogen,
        "Soil_Phosphorus": request.soil_phosphorus,
        "Soil_Potassium": request.soil_potassium,
        "Soil_pH": request.soil_ph,
        "Soil_Moisture": request.soil_moisture,
        "Historical_Temperature": request.historical_temperature,
        "Historical_Rainfall": request.historical_rainfall,
        "Historical_Humidity": request.historical_humidity,
        "Potential_Diseases": request.potential_diseases,
    }
    return await asyncio.to_thread(_run_yield_prediction_sync, input_data, request.historical_rainfall)


# ─────────────────────────────────────────────────────────────────────────────
# Disease Detection — Interactive Q&A + Threadpool ONNX Vision Scan
# ─────────────────────────────────────────────────────────────────────────────

@app.post("/disease-detection/start", tags=["Disease Detection"])
async def start_disease_detection():
    session_id = str(uuid.uuid4())
    session = detection_api.start_diagnosis_session(session_id)
    q = session["question"]
    return {
        "session_id": session_id,
        "question": {
            "id": q.id,
            "text": q.question_text,
            "options": q.options,
            "type": q.question_type.value,
        },
        "progress": session["progress"],
        "total_questions": session["total_questions"],
    }


@app.post("/disease-detection/answer", tags=["Disease Detection"])
async def submit_disease_answer(request: DiseaseDetectionRequest):
    if request.question_id is None or request.answer is None:
        raise HTTPException(status_code=422, detail="Both question_id and answer are required.")
    response = detection_api.submit_answer(request.session_id, request.question_id, request.answer)
    if "error" in response:
        raise HTTPException(status_code=400, detail=response["error"])

    result: Dict[str, Any] = {
        "success": response["success"],
        "progress": response["progress"],
        "completed": response["completed"],
    }
    if response.get("next_question"):
        nq = response["next_question"]
        result["next_question"] = {
            "id": nq.id,
            "text": nq.question_text,
            "options": nq.options,
            "type": nq.question_type.value,
        }
    if response.get("diagnosis"):
        result["diagnosis"] = response["diagnosis"]
    return result


@app.get("/disease-detection/status/{session_id}", tags=["Disease Detection"])
async def get_detection_status(session_id: str):
    status = detection_api.get_session_status(session_id)
    if "error" in status:
        raise HTTPException(status_code=404, detail=status["error"])
    return status


def _validate_and_scan_image(image_bytes: bytes) -> Dict[str, Any]:
    try:
        with Image.open(io.BytesIO(image_bytes)) as img:
            img.verify()
    except (UnidentifiedImageError, Exception) as exc:
        raise ValueError("Uploaded file is not a valid JPEG/PNG/WebP image.") from exc
    return vision_predictor.predict_image(image_bytes)


@app.post("/disease-detection/scan", tags=["Disease Detection"])
async def scan_crop_disease(file: UploadFile = File(...)):
    image_bytes = await file.read(MAX_UPLOAD_BYTES + 1)
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Empty file uploaded.")
    if len(image_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="Image exceeds the 5 MB upload limit.")

    try:
        diagnosis = await asyncio.to_thread(_validate_and_scan_image, image_bytes)
        return {"success": True, "diagnosis": diagnosis}
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve)) from ve
    except Exception as exc:
        logger.error("Vision scan failed: %s", exc)
        raise HTTPException(status_code=500, detail="Vision inference failed.") from exc


# ─────────────────────────────────────────────────────────────────────────────
# Market Prices, Pest Alerts & Government Schemes
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/market-prices", tags=["Market Intelligence"])
async def get_market_prices(
    district_id: Optional[str] = None,
    crop_id: Optional[str] = None,
    state: Optional[str] = None,
):
    prices = await fetch_live_market_prices(state=state)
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

    source_mode = prices[0].get("source", "sample") if prices else "sample"
    return {
        "prices": prices,
        "date": date.today().isoformat(),
        "count": len(prices),
        "source": source_mode,
    }


@app.get("/pest-alerts", tags=["Pest Intelligence"])
async def get_pest_alerts(
    district_id: Optional[str] = None,
    state: Optional[str] = None,
):
    d_int = int(district_id) if (district_id and district_id.isdigit()) else None
    alerts = build_pest_alerts(district_id=d_int, state=state)
    return {"alerts": alerts, "count": len(alerts), "date": date.today().isoformat()}


@app.get("/government-schemes", tags=["Farmer Support"])
async def get_government_schemes(state: Optional[str] = Query(default=None)):
    """Return Central schemes + matching State schemes across India."""
    if not state or state.strip().lower() in ("all", "india", "all india"):
        schemes = list(GOVERNMENT_SCHEMES)
    else:
        q = state.strip().lower()
        schemes = [
            s for s in GOVERNMENT_SCHEMES
            if s["state"].lower() in ("all india", q)
        ]
    return {"schemes": schemes, "count": len(schemes)}


# ─────────────────────────────────────────────────────────────────────────────
# Unified 12-Language Pan-India Chatbot Endpoints
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/chatbot/languages", tags=["Chatbot"])
async def list_chatbot_languages():
    return {"languages": SUPPORTED_LANGUAGES, "total": len(SUPPORTED_LANGUAGES)}


@app.post("/chatbot/session", tags=["Chatbot"])
async def create_chatbot_session(payload: Optional[ChatbotSessionRequest] = None):
    user_id = payload.user_id if (payload and payload.user_id) else f"farmer_{uuid.uuid4().hex[:8]}"
    lang = payload.language if (payload and payload.language) else "en"
    session_id = multilingual_chatbot.create_session(user_id=user_id, language=lang)
    return {"session_id": session_id, "user_id": user_id, "language": lang}


@app.post("/chatbot/message", tags=["Chatbot"])
@app.post("/chat", tags=["Chatbot"])
async def send_chatbot_message(payload: ChatbotMessageRequest):
    district_name = (payload.district or "Khordha").strip()
    matched_district = next(
        (d for d in ALL_INDIA_DISTRICTS if d["name"].lower() == district_name.lower()),
        ALL_INDIA_DISTRICTS[0],
    )
    state_name = (payload.state or matched_district["state"]).strip()
    weather = await fetch_live_weather(matched_district["latitude"], matched_district["longitude"])
    soil = get_soil_for_district(matched_district["id"])

    weather_str = f"{weather['temperature']}°C, {weather['humidity']}% humidity, {weather['weather_condition']}"
    soil_str = f"N:{soil['nitrogen']} P:{soil['phosphorus']} K:{soil['potassium']} pH:{soil['ph']} ({soil['soil_type']})"

    result = await asyncio.to_thread(
        multilingual_chatbot.generate_reply,
        payload.message,
        payload.session_id,
        payload.language,
        matched_district["name"],
        state_name,
        (payload.crop or "Rice").strip(),
        weather_str,
        soil_str,
    )
    # Include top-level `reply` alias alongside `response` object so both /chat and /chatbot/message clients work
    result["reply"] = result["response"]["text"]
    result["weather"] = weather_str
    return result


@app.get("/chatbot/history/{session_id}", tags=["Chatbot"])
async def get_chatbot_history(session_id: str):
    history = multilingual_chatbot.get_session_history(session_id)
    if "error" in history:
        raise HTTPException(status_code=404, detail=history["error"])
    return history


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", "8001"))
    uvicorn.run("app.main:app", host="0.0.0.0", port=port, reload=False)
