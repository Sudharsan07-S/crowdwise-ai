import json
from pathlib import Path
from typing import List, Optional

import joblib
import numpy as np
import pandas as pd
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

from train_model import FEATURE_COLUMNS, MODELS_DIR, train_models

app = FastAPI(
    title="CrowdWise AI ML Prediction Service",
    description="Scikit-learn crowd density and queue waiting time prediction API.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class PredictionInput(BaseModel):
    hour_of_day: int = Field(18, ge=0, le=23)
    day_of_week: int = Field(5, ge=0, le=6)
    is_weekend: int = Field(1, ge=0, le=1)
    festival_tier: int = Field(2, ge=1, le=3)
    venue_capacity: int = Field(15000, ge=100, le=500000)
    active_gates: int = Field(8, ge=1, le=100)
    weather_index: int = Field(0, ge=0, le=2)


class Forecast24hInput(BaseModel):
    day_of_week: int = Field(5, ge=0, le=6)
    is_weekend: int = Field(1, ge=0, le=1)
    festival_tier: int = Field(2, ge=1, le=3)
    venue_capacity: int = Field(15000, ge=100, le=500000)
    active_gates: int = Field(8, ge=1, le=100)
    weather_index: int = Field(0, ge=0, le=2)


class RetrainRecord(BaseModel):
    hour_of_day: int = Field(..., ge=0, le=23)
    day_of_week: int = Field(..., ge=0, le=6)
    is_weekend: int = Field(..., ge=0, le=1)
    festival_tier: int = Field(..., ge=1, le=3)
    venue_capacity: int = Field(..., ge=100, le=500000)
    active_gates: int = Field(..., ge=1, le=100)
    weather_index: int = Field(0, ge=0, le=2)
    crowd_density_pct: float = Field(..., ge=0, le=100)
    queue_wait_minutes: float = Field(..., ge=0, le=240)


class RetrainPayload(BaseModel):
    records: List[RetrainRecord] = Field(default_factory=list)


_density_model = None
_wait_model = None
_metadata: Optional[dict] = None


def ensure_models_loaded():
    global _density_model, _wait_model, _metadata
    density_path = MODELS_DIR / "crowd_density_model.joblib"
    wait_path = MODELS_DIR / "queue_wait_model.joblib"
    meta_path = MODELS_DIR / "metadata.json"

    if not density_path.exists() or not wait_path.exists() or not meta_path.exists():
        _metadata = train_models()

    _density_model = joblib.load(density_path)
    _wait_model = joblib.load(wait_path)
    with open(meta_path, "r", encoding="utf-8") as f:
        _metadata = json.load(f)


def classify_congestion(density_pct: float) -> str:
    if density_pct >= 85:
        return "Critical"
    if density_pct >= 65:
        return "High"
    if density_pct >= 40:
        return "Moderate"
    return "Low"


def build_feature_frame(rows: list[dict]) -> pd.DataFrame:
    df = pd.DataFrame(rows)
    df["capacity_per_gate"] = df["venue_capacity"] / df["active_gates"].clip(lower=1)
    return df[FEATURE_COLUMNS]


@app.on_event("startup")
def startup_event():
    ensure_models_loaded()


@app.get("/health")
def health():
    ensure_models_loaded()
    return {
        "status": "ok",
        "service": "crowdwise-ml-service",
        "model_loaded": _density_model is not None and _wait_model is not None,
        "metadata": _metadata,
    }


@app.post("/predict")
def predict(payload: PredictionInput):
    ensure_models_loaded()
    features = build_feature_frame([payload.model_dump()])
    density = float(np.clip(_density_model.predict(features)[0], 0, 100))
    wait_min = float(np.clip(_wait_model.predict(features)[0], 0, 240))

    return {
        "predicted_density_pct": round(density, 1),
        "predicted_wait_minutes": round(wait_min, 1),
        "congestion_level": classify_congestion(density),
        "model_version": _metadata["model_version"],
    }


@app.post("/forecast-24h")
def forecast_24h(payload: Forecast24hInput):
    ensure_models_loaded()
    base = payload.model_dump()
    rows = [{**base, "hour_of_day": hour} for hour in range(24)]
    features = build_feature_frame(rows)

    densities = np.clip(_density_model.predict(features), 0, 100)
    waits = np.clip(_wait_model.predict(features), 0, 240)

    hourly = []
    for hour in range(24):
        d = round(float(densities[hour]), 1)
        w = round(float(waits[hour]), 1)
        hourly.append(
            {
                "hour": hour,
                "label": f"{hour:02d}:00",
                "predicted_density_pct": d,
                "predicted_wait_minutes": w,
                "congestion_level": classify_congestion(d),
            }
        )

    peak_entry = max(hourly, key=lambda x: x["predicted_density_pct"])
    best_entry = min(
        [h for h in hourly if 8 <= h["hour"] <= 22],
        key=lambda x: x["predicted_wait_minutes"],
    )

    return {
        "hourly": hourly,
        "peak_hour": peak_entry,
        "recommended_arrival_hour": best_entry,
        "model_version": _metadata["model_version"],
        "metrics": _metadata["metrics"],
    }


@app.post("/retrain")
def retrain(payload: RetrainPayload):
    global _density_model, _wait_model, _metadata
    extra = [r.model_dump() for r in payload.records]
    _metadata = train_models(extra_records=extra)
    _density_model = joblib.load(MODELS_DIR / "crowd_density_model.joblib")
    _wait_model = joblib.load(MODELS_DIR / "queue_wait_model.joblib")
    return {
        "status": "retrained",
        "metadata": _metadata,
    }
