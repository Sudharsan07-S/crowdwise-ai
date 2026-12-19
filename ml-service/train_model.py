import json
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.metrics import mean_absolute_error, r2_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

BASE_DIR = Path(__file__).resolve().parent
DATA_PATH = BASE_DIR / "data" / "historical_festival_queues.csv"
MODELS_DIR = BASE_DIR / "models"

FEATURE_COLUMNS = [
    "hour_of_day",
    "day_of_week",
    "is_weekend",
    "festival_tier",
    "venue_capacity",
    "active_gates",
    "weather_index",
    "capacity_per_gate",
]


def engineer_features(df: pd.DataFrame) -> pd.DataFrame:
    enriched = df.copy()
    safe_gates = enriched["active_gates"].clip(lower=1)
    enriched["capacity_per_gate"] = enriched["venue_capacity"] / safe_gates
    return enriched[FEATURE_COLUMNS]


def train_models(extra_records: list[dict] | None = None) -> dict:
    MODELS_DIR.mkdir(parents=True, exist_ok=True)
    df = pd.read_csv(DATA_PATH)

    if extra_records:
        extra_df = pd.DataFrame(extra_records)
        required_cols = [
            "hour_of_day",
            "day_of_week",
            "is_weekend",
            "festival_tier",
            "venue_capacity",
            "active_gates",
            "weather_index",
            "crowd_density_pct",
            "queue_wait_minutes",
        ]
        if all(col in extra_df.columns for col in required_cols):
            df = pd.concat([df, extra_df[required_cols]], ignore_index=True)

    X = engineer_features(df)
    y_density = df["crowd_density_pct"].astype(float)
    y_wait = df["queue_wait_minutes"].astype(float)

    X_train, X_test, yd_train, yd_test, yw_train, yw_test = train_test_split(
        X, y_density, y_wait, test_size=0.2, random_state=42
    )

    density_pipeline = Pipeline(
        steps=[
            ("scaler", StandardScaler()),
            (
                "regressor",
                RandomForestRegressor(
                    n_estimators=180,
                    max_depth=10,
                    random_state=42,
                ),
            ),
        ]
    )

    wait_pipeline = Pipeline(
        steps=[
            ("scaler", StandardScaler()),
            (
                "regressor",
                GradientBoostingRegressor(
                    n_estimators=160,
                    learning_rate=0.06,
                    max_depth=4,
                    random_state=42,
                ),
            ),
        ]
    )

    density_pipeline.fit(X_train, yd_train)
    wait_pipeline.fit(X_train, yw_train)

    density_preds = np.clip(density_pipeline.predict(X_test), 0, 100)
    wait_preds = np.clip(wait_pipeline.predict(X_test), 0, 240)

    density_mae = float(mean_absolute_error(yd_test, density_preds))
    density_r2 = float(r2_score(yd_test, density_preds))
    wait_mae = float(mean_absolute_error(yw_test, wait_preds))
    wait_r2 = float(r2_score(yw_test, wait_preds))

    version = f"sklearn-rf-gbr-{datetime.now(timezone.utc).strftime('%Y%m%d%H%M%S')}"
    metadata = {
        "model_version": version,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "total_samples": int(len(df)),
        "extra_samples": int(len(extra_records)) if extra_records else 0,
        "features": FEATURE_COLUMNS,
        "metrics": {
            "density_mae": round(density_mae, 2),
            "density_r2": round(density_r2, 4),
            "wait_mae": round(wait_mae, 2),
            "wait_r2": round(wait_r2, 4),
        },
    }

    joblib.dump(density_pipeline, MODELS_DIR / "crowd_density_model.joblib")
    joblib.dump(wait_pipeline, MODELS_DIR / "queue_wait_model.joblib")
    with open(MODELS_DIR / "metadata.json", "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)

    return metadata


if __name__ == "__main__":
    result = train_models()
    print(json.dumps(result, indent=2))
