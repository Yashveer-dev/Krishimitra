"""
Pan-India Multilingual Agricultural Chatbot Engine.
Supports 12 Indian languages with Unicode script auto-detection, Gemini 2.5 Flash grounding,
optional Bhashini NMT integration, and zero-dependency offline JSON locale fallbacks.
"""
from collections import OrderedDict
from datetime import datetime
import json
import logging
import os
import re
import urllib.request
import uuid
from typing import Any, Dict, List, Optional

logger = logging.getLogger("krishimitra.chatbot")

MAX_CHAT_SESSIONS = 500

_LOCALES_PATH = os.path.join(
    os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
    "locales",
    "indian_languages.json",
)

with open(_LOCALES_PATH, "r", encoding="utf-8") as _f:
    LOCALE_DATA: Dict[str, Any] = json.load(_f)["languages"]

SUPPORTED_LANGUAGES: List[Dict[str, str]] = [
    {"code": code, "name": meta["name"], "native_name": meta["native_name"]}
    for code, meta in LOCALE_DATA.items()
]

# Unicode script block detectors for Indian languages
_SCRIPT_RANGES = [
    ("or", re.compile(r"[\u0B00-\u0B7F]")),  # Odia
    ("te", re.compile(r"[\u0C00-\u0C7F]")),  # Telugu
    ("ta", re.compile(r"[\u0B80-\u0BFF]")),  # Tamil
    ("gu", re.compile(r"[\u0A80-\u0AFF]")),  # Gujarati
    ("pa", re.compile(r"[\u0A00-\u0A7F]")),  # Gurmukhi (Punjabi)
    ("kn", re.compile(r"[\u0C80-\u0CFF]")),  # Kannada
    ("ml", re.compile(r"[\u0D00-\u0D7F]")),  # Malayalam
    ("bn", re.compile(r"[\u0980-\u09FF]")),  # Bengali / Assamese
    ("hi", re.compile(r"[\u0900-\u097F]")),  # Devanagari (Hindi / Marathi)
]

_MARATHI_HINTS = ("आहे", "नाही", "शेतकरी", "पीक", "खत", "पाऊस", "हवामान", "कसे", "माझ्या")
_ASSAMESE_HINTS = ("আছে", "নহয়", "খেতি", "বতৰ", "শস্য", "কেনেকৈ", "ৰোগ")

_CATEGORY_KEYWORDS = {
    "weather": (
        "weather", "rain", "temperature", "monsoon", "humidity", "forecast", "wind",
        "मौसम", "बारिश", "वर्षा", "तापमान", "हवामान", "पाऊस", "ଆବହାବା", "ବୃଷ୍ଟି", "ପାଣିପାଗ",
        "వాతావరణం", "వర్షం", "வானிலை", "மழை", "আবহাওয়া", "বৃষ্টি", "বতৰ", "હવામાન", "ਮੌਸਮ", "ಹವಾಮಾನ", "കാലാവസ്ഥ",
    ),
    "disease": (
        "disease", "blight", "pest", "yellow", "spot", "fungus", "leaf", "rot", "rust", "spray", "insect",
        "रोग", "कीट", "पत्ती", "धब्बे", "दवा", "फवारणी", "करपा", "ରୋଗ", "ପୋକ", "ପତ୍ର",
        "తెగులు", "పురుగు", "நோய்", "பூச்சி", "রোগ", "পোকা", "રોગ", "જીવાત", "ਬਿਮਾਰੀ", "ರೋಗ", "രോഗം",
    ),
    "market": (
        "price", "market", "mandi", "msp", "rate", "sell", "quintal", "enam",
        "भाव", "मंडी", "कीमत", "दाम", "बाजारभाव", "ଦାମ", "ବଜାର", "ମଣ୍ଡି",
        "ధర", "మార్కెట్", "விலை", "சந்தை", "দাম", "মান্ডি", "ભાવ", "ਭਾਅ", "ਮੰਡੀ", "ಬೆಲೆ", "വില",
    ),
    "schemes": (
        "scheme", "subsidy", "pm-kisan", "pmkisan", "pmfby", "insurance", "kalia", "loan", "kcc", "government", "soil card",
        "योजना", "सब्सिडी", "अनुदान", "बीमा", "किसान सम्मान", "ଯୋଜନା", "ସବସିଡି", "ବୀମା",
        "పథకం", "సబ్సిడీ", "திட்டம்", "மானியம்", "প্রকল্প", "ভর্তুকি", "યોજના", "ਸਕੀਮ", "ಯೋಜನೆ", "പദ്ധതി",
    ),
}


def detect_indian_language(text: str, preferred_language: Optional[str] = None) -> str:
    """Detect Indian language from Unicode script or explicit language preference."""
    for lang_code, pattern in _SCRIPT_RANGES:
        if pattern.search(text):
            if lang_code == "hi" and any(tok in text for tok in _MARATHI_HINTS):
                return "mr"
            if lang_code == "bn" and any(tok in text for tok in _ASSAMESE_HINTS):
                return "as"
            if preferred_language in ("mr", "hi") and lang_code == "hi":
                return preferred_language
            if preferred_language in ("as", "bn") and lang_code == "bn":
                return preferred_language
            return lang_code

    if preferred_language and preferred_language in LOCALE_DATA:
        return preferred_language
    return "en"


def classify_agri_intent(text: str) -> str:
    lowered = text.lower()
    best_cat = "general"
    best_hits = 0
    for cat, words in _CATEGORY_KEYWORDS.items():
        hits = sum(1 for w in words if w in lowered)
        if hits > best_hits:
            best_hits = hits
            best_cat = cat
    return best_cat


def _call_gemini_multilingual(
    message: str,
    lang_code: str,
    district: str,
    state: str,
    crop: str,
    weather_summary: str,
    soil_summary: str,
) -> Optional[str]:
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        return None

    lang_meta = LOCALE_DATA.get(lang_code, LOCALE_DATA["en"])
    lang_label = f"{lang_meta['name']} ({lang_meta['native_name']})"
    url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key={api_key}"

    system_prompt = (
        f"You are KrishiMitra, a practical agricultural assistant for Indian farmers across all states. "
        f"Respond strictly in {lang_label} using 3 to 4 concise bullet points starting with '•'. "
        f"Ground your advice in the farmer's location ({district}, {state}), crop ({crop}), "
        f"weather ({weather_summary}), and soil profile ({soil_summary}). "
        f"Never prescribe hazardous banned pesticides; recommend consulting the local KVK for chemical dosages."
    )
    payload = {
        "system_instruction": {"parts": [{"text": system_prompt}]},
        "contents": [{"role": "user", "parts": [{"text": message[:1200]}]}],
        "generationConfig": {"temperature": 0.35, "maxOutputTokens": 380},
    }
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=8) as resp:
            body = json.loads(resp.read().decode("utf-8"))
            candidates = body.get("candidates", [])
            if candidates:
                parts = candidates[0].get("content", {}).get("parts", [])
                if parts and parts[0].get("text"):
                    return str(parts[0]["text"]).strip()
    except Exception as exc:
        logger.warning("Gemini 2.5 Flash request failed (%s); using offline Indian-language responder.", exc)
    return None


class PanIndiaMultilingualChatbot:
    def __init__(self) -> None:
        self.sessions: "OrderedDict[str, Dict[str, Any]]" = OrderedDict()

    def create_session(self, user_id: str, language: str = "en") -> str:
        session_id = f"session_{uuid.uuid4().hex[:12]}"
        while len(self.sessions) >= MAX_CHAT_SESSIONS:
            self.sessions.popitem(last=False)
        self.sessions[session_id] = {
            "user_id": user_id,
            "language": language if language in LOCALE_DATA else "en",
            "created_at": datetime.now().isoformat(),
            "messages": [],
        }
        return session_id

    def generate_reply(
        self,
        message: str,
        session_id: Optional[str] = None,
        preferred_language: Optional[str] = None,
        district: str = "Khordha",
        state: str = "Odisha",
        crop: str = "Rice",
        weather_summary: str = "30°C, 72% humidity",
        soil_summary: str = "N:45 P:19 K:34 pH:6.8",
    ) -> Dict[str, Any]:
        if not session_id or session_id not in self.sessions:
            session_id = self.create_session("auto_user", preferred_language or "en")

        session = self.sessions[session_id]
        lang_code = detect_indian_language(
            message, preferred_language or session.get("language", "en")
        )
        session["language"] = lang_code
        lang_meta = LOCALE_DATA.get(lang_code, LOCALE_DATA["en"])
        category = classify_agri_intent(message)

        gemini_text = _call_gemini_multilingual(
            message=message,
            lang_code=lang_code,
            district=district,
            state=state,
            crop=crop,
            weather_summary=weather_summary,
            soil_summary=soil_summary,
        )

        if gemini_text:
            reply_text = gemini_text
            source = "gemini-2.5-flash"
            confidence = 0.92
        else:
            template = lang_meta["templates"].get(category, lang_meta["templates"]["general"])
            reply_text = template.format(
                district=district,
                state=state,
                crop=crop,
                weather=weather_summary,
            )
            source = "offline_indic_locale"
            confidence = 0.86 if category != "general" else 0.78

        now_iso = datetime.now().isoformat()
        session["messages"].append(
            {"type": "user", "text": message, "language": lang_code, "timestamp": now_iso}
        )
        session["messages"].append(
            {
                "type": "bot",
                "text": reply_text,
                "language": lang_code,
                "category": category,
                "confidence": confidence,
                "source": source,
                "timestamp": now_iso,
            }
        )

        return {
            "success": True,
            "session_id": session_id,
            "response": {
                "text": reply_text,
                "language": lang_code,
                "language_name": lang_meta["name"],
                "native_name": lang_meta["native_name"],
                "category": category,
                "confidence": confidence,
                "source": source,
                "follow_up_questions": lang_meta["follow_up"],
            },
        }

    def get_session_history(self, session_id: str) -> Dict[str, Any]:
        if session_id not in self.sessions:
            return {"error": "Invalid session"}
        sess = self.sessions[session_id]
        return {
            "session_id": session_id,
            "language": sess["language"],
            "messages": sess["messages"],
            "created_at": sess["created_at"],
        }
