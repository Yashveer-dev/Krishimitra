"""
KrishimitraAI — Gemini-powered Bilingual Chatbot Router
--------------------------------------------------------
Mounts at /api/chat via main.py include_router().

Graceful degradation:
  - If GEMINI_API_KEY is set → uses Google Gemini
  - If not set            → falls back to the local rule-based BilingualChatbot
                            (ml/chatbot.py) — demo never crashes.
"""
import os
import logging
from fastapi import APIRouter
from pydantic import BaseModel

logger = logging.getLogger(__name__)
router = APIRouter(tags=["Chatbot"])

# ── Lazy Gemini initialisation ────────────────────────────────────────────────
_gemini_chat_sessions: dict = {}
_gemini_available = False

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")
if GEMINI_API_KEY:
    try:
        import google.generativeai as genai
        genai.configure(api_key=GEMINI_API_KEY)
        _gemini_available = True
        logger.info("Gemini API configured successfully.")
    except Exception as _e:
        logger.warning(f"google-generativeai not available: {_e}. Using rule-based fallback.")

# ── Local rule-based fallback ─────────────────────────────────────────────────
try:
    import sys
    _ml_path = os.path.join(os.path.dirname(__file__), "..")
    if _ml_path not in sys.path:
        sys.path.insert(0, _ml_path)
    from ml.chatbot import BilingualChatbot as _BilingualChatbot
    _local_chatbot = _BilingualChatbot()
    logger.info("Local BilingualChatbot loaded as fallback.")
except Exception as _e:
    _local_chatbot = None
    logger.warning(f"Could not load local chatbot: {_e}")

# ── Dataset context helper ────────────────────────────────────────────────────
_dataset_df = None
try:
    import pandas as _pd
    _dataset_path = os.path.join(
        os.path.dirname(__file__), "..", "data", "raw",
        "flawless_odisha_agriculture_dataset.csv"
    )
    if os.path.exists(_dataset_path):
        _dataset_df = _pd.read_csv(_dataset_path)
        logger.info("Dataset loaded for chatbot context.")
    else:
        logger.info("Dataset CSV not found — chatbot will run without dataset context.")
except Exception as _e:
    logger.warning(f"Dataset load failed: {_e}")


def _get_dataset_context(district: str, crop: str) -> str:
    if _dataset_df is None or _dataset_df.empty:
        return ""
    try:
        df = _dataset_df
        mask = (df["District"].str.lower() == district.lower()) & \
               (df["Crop_Name"].str.lower() == crop.lower())
        filtered = df[mask]
        if filtered.empty:
            filtered = df[df["District"].str.lower() == district.lower()]
        if filtered.empty:
            filtered = df.head(3)
        parts = []
        for _, row in filtered.head(3).iterrows():
            parts.append(
                f"Crop: {row.get('Crop_Name','')}, District: {row.get('District','')}, "
                f"Season: {row.get('Season','')}, "
                f"NPK: {row.get('Soil_Nitrogen','')}/{row.get('Soil_Phosphorus','')}/{row.get('Soil_Potassium','')}, "
                f"Disease: {row.get('Disease_Name','')}, Remedy: {row.get('Remedy_Treatment','')}, "
                f"Avg Yield: {row.get('Actual_Yield','')} kg/ha."
            )
        return " ".join(parts)
    except Exception as e:
        logger.warning(f"Dataset context error: {e}")
        return ""


def _get_weather_summary(district_name: str) -> str:
    """Best-effort live weather; always returns a string, never raises."""
    import requests as _req
    ow_key = os.getenv("OPENWEATHER_API_KEY", "")
    if ow_key:
        try:
            url = (
                f"http://api.openweathermap.org/data/2.5/weather"
                f"?q={district_name},IN&appid={ow_key}&units=metric"
            )
            res = _req.get(url, timeout=3).json()
            if res.get("cod") == 200:
                temp = res["main"]["temp"]
                hum = res["main"]["humidity"]
                desc = res["weather"][0]["description"]
                return f"Live: {temp}°C, {hum}% humidity, {desc}."
        except Exception as e:
            logger.debug(f"Weather fetch failed for {district_name}: {e}")
    # Contextual mock by region
    WEATHER_FALLBACKS = {
        "khordha": "32°C, 78% humidity, partly cloudy.",
        "cuttack": "31°C, 75% humidity, mostly sunny.",
        "puri": "30°C, 80% humidity, coastal breeze.",
    }
    key = district_name.lower()
    return WEATHER_FALLBACKS.get(key, f"~32°C, ~75% humidity, standard agricultural conditions in {district_name}.")


# ── Request / Response Models ─────────────────────────────────────────────────

class ChatRequest(BaseModel):
    session_id: str
    district: str
    crop: str
    message: str


# ── Endpoint ──────────────────────────────────────────────────────────────────

@router.post("/chat")
def chat_endpoint(payload: ChatRequest):
    """
    Bilingual farmer chatbot.

    Priority:
    1. Google Gemini (if API key present)
    2. Local rule-based BilingualChatbot (offline fallback)
    """
    weather_info = _get_weather_summary(payload.district)
    data_context = _get_dataset_context(payload.district, payload.crop)

    # ── Gemini path ───────────────────────────────────────────────────────────
    if _gemini_available:
        try:
            system_instruction = (
                "You are KrishiMitra, an expert AI agricultural advisor for Odisha farmers. "
                "Answer in the farmer's language (Odia or English). "
                "Use short bullet points with '•'. Never write dense paragraphs. "
                "Be practical, localised, and compassionate."
            )
            if payload.session_id not in _gemini_chat_sessions:
                model = genai.GenerativeModel(  # type: ignore[name-defined]
                    model_name="gemini-1.5-flash",
                    system_instruction=system_instruction
                )
                _gemini_chat_sessions[payload.session_id] = model.start_chat(history=[])

            chat = _gemini_chat_sessions[payload.session_id]
            prompt = (
                f"District: {payload.district}\n"
                f"Crop: {payload.crop}\n"
                f"Weather: {weather_info}\n"
                f"Dataset Context: {data_context}\n"
                f"Farmer Question: {payload.message}"
            )
            response = chat.send_message(prompt)
            return {
                "reply": response.text,
                "weather": weather_info,
                "source": "gemini"
            }
        except Exception as e:
            logger.warning(f"Gemini call failed ({e}); falling back to rule-based chatbot.")

    # ── Local rule-based fallback ─────────────────────────────────────────────
    if _local_chatbot:
        try:
            resp = _local_chatbot.generate_response(payload.message)
            return {
                "reply": resp.text,
                "weather": weather_info,
                "follow_up_questions": resp.follow_up_questions,
                "source": "local"
            }
        except Exception as e:
            logger.error(f"Local chatbot also failed: {e}")

    # ── Last-resort static fallback ───────────────────────────────────────────
    return {
        "reply": (
            f"• Weather in {payload.district}: {weather_info}\n"
            f"• For {payload.crop}, ensure balanced NPK and adequate irrigation.\n"
            f"• Please consult your local Krishi Vigyan Kendra for personalised advice."
        ),
        "weather": weather_info,
        "source": "static_fallback"
    }