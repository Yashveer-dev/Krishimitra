import io
from PIL import Image
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def _make_sample_leaf_png() -> bytes:
    img = Image.new("RGB", (256, 256), color=(58, 128, 46))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def test_health_reports_pan_india_coverage_and_onnx():
    res = client.get("/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "healthy"
    assert body["coverage"]["states"] == 28
    assert body["coverage"]["districts"] >= 60
    assert len(body["coverage"]["languages"]) == 12
    assert body["models"]["onnx_vision"] is True


def test_all_districts_are_unique_and_include_30_odisha_plus_other_states():
    res = client.get("/districts")
    assert res.status_code == 200
    districts = res.json()["districts"]
    names_by_state = {(d["state"], d["name"]) for d in districts}
    assert len(names_by_state) == len(districts)

    odisha = [d for d in districts if d["state"] == "Odisha"]
    assert len(odisha) == 30
    assert any(d["name"] == "Jajpur" for d in odisha)


def test_state_filtering_returns_state_specific_districts():
    up = client.get("/districts?state=Uttar Pradesh").json()["districts"]
    assert any(d["name"] == "Deoria" for d in up)

    ap = client.get("/districts?state=AP").json()["districts"]
    assert any(d["name"] == "Guntur" for d in ap)


def test_district_soil_includes_moisture_percentage_and_404_on_unknown():
    res = client.get("/districts/31/soil")
    assert res.status_code == 200
    soil = res.json()["soil_health"]
    assert "moisture_percentage" in soil
    assert soil["nitrogen"] > 0

    missing = client.get("/districts/99999/soil")
    assert missing.status_code == 404


def test_government_schemes_returns_non_null_central_and_state_schemes():
    res = client.get("/government-schemes?state=Odisha")
    assert res.status_code == 200
    body = res.json()
    assert body["count"] >= 6
    names = [s["name"] for s in body["schemes"]]
    assert any("PM-KISAN" in n for n in names)
    assert any("KALIA" in n for n in names)


def test_yield_prediction_penalizes_severe_drought_vs_normal_monsoon():
    base_payload = {
        "crop_name": "Rice",
        "season": "Kharif",
        "crop_type": "Cereal",
        "district": "Deoria",
        "soil_nitrogen": 48.0,
        "soil_phosphorus": 22.0,
        "soil_potassium": 38.0,
        "soil_ph": 7.0,
        "soil_moisture": 65.0,
        "historical_temperature": 29.0,
        "historical_rainfall": 1150.0,
        "historical_humidity": 78.0,
    }
    normal_res = client.post("/predict-yield", json=base_payload)
    assert normal_res.status_code == 200
    normal_yield = normal_res.json()["predictions"]["ensemble"]

    drought_payload = {**base_payload, "historical_rainfall": 40.0, "soil_moisture": 12.0}
    drought_res = client.post("/predict-yield", json=drought_payload)
    assert drought_res.status_code == 200
    drought_yield = drought_res.json()["predictions"]["ensemble"]

    assert normal_yield > drought_yield


def test_yield_prediction_rejects_impossible_soil_ph():
    bad = {
        "crop_name": "Rice",
        "season": "Kharif",
        "crop_type": "Cereal",
        "district": "Khordha",
        "soil_nitrogen": 40.0,
        "soil_phosphorus": 18.0,
        "soil_potassium": 30.0,
        "soil_ph": 14.5,
        "soil_moisture": 60.0,
        "historical_temperature": 28.0,
        "historical_rainfall": 900.0,
        "historical_humidity": 75.0,
    }
    res = client.post("/predict-yield", json=bad)
    assert res.status_code == 422


def test_onnx_vision_scan_executes_and_profiles_latency():
    png_bytes = _make_sample_leaf_png()
    res = client.post(
        "/disease-detection/scan",
        files={"file": ("leaf.png", png_bytes, "image/png")},
    )
    assert res.status_code == 200
    diag = res.json()["diagnosis"]
    assert "disease_name" in diag
    assert "inference_ms" in diag
    assert diag["inference_ms"] > 0
    assert "low_confidence_warning" in diag


def test_vision_scan_rejects_empty_and_corrupt_uploads():
    empty_res = client.post(
        "/disease-detection/scan",
        files={"file": ("empty.png", b"", "image/png")},
    )
    assert empty_res.status_code == 400

    corrupt_res = client.post(
        "/disease-detection/scan",
        files={"file": ("not_an_image.txt", b"hello world", "text/plain")},
    )
    assert corrupt_res.status_code == 400


def test_multilingual_chatbot_auto_detects_indic_scripts_and_api_prefix():
    # Hindi (Devanagari) via /api/chat (verifies strip_api_prefix middleware + router match!)
    hi_res = client.post(
        "/api/chat",
        json={"message": "आज मौसम कैसा है?", "district": "Deoria", "crop": "Wheat"},
    )
    assert hi_res.status_code == 200
    hi_body = hi_res.json()["response"]
    assert hi_body["language"] == "hi"
    assert "Deoria" in hi_body["text"]

    # Odia script
    or_res = client.post(
        "/chatbot/message",
        json={"message": "ଆଜି ପାଣିପାଗ କେମିତି ଅଛି?", "district": "Khordha", "crop": "Rice"},
    )
    assert or_res.status_code == 200
    assert or_res.json()["response"]["language"] == "or"

    # Telugu script
    te_res = client.post(
        "/chatbot/message",
        json={"message": "నా పంటకు తెగులు నివారణ ఎలా?", "district": "Guntur", "crop": "Tomato"},
    )
    assert te_res.status_code == 200
    assert te_res.json()["response"]["language"] == "te"
    assert te_res.json()["response"]["category"] == "disease"

    # Tamil explicit language preference even with English/romanized query
    ta_res = client.post(
        "/chatbot/message",
        json={"message": "government subsidy schemes", "language": "ta", "district": "Thanjavur", "crop": "Rice"},
    )
    assert ta_res.status_code == 200
    assert ta_res.json()["response"]["language"] == "ta"
    assert ta_res.json()["response"]["category"] == "schemes"
