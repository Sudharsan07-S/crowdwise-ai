import sys
import unittest
from pathlib import Path

ML_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ML_DIR))

import app as ml_app  # noqa: E402


class TestMlService(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        ml_app.ensure_models_loaded()

    def test_health_endpoint(self):
        res = ml_app.health()
        self.assertEqual(res["status"], "ok")
        self.assertTrue(res["model_loaded"])
        self.assertIn("density_r2", res["metadata"]["metrics"])

    def test_single_prediction_bounds(self):
        payload = ml_app.PredictionInput(
            hour_of_day=19,
            day_of_week=5,
            is_weekend=1,
            festival_tier=2,
            venue_capacity=15000,
            active_gates=8,
            weather_index=0,
        )
        res = ml_app.predict(payload)
        self.assertGreaterEqual(res["predicted_density_pct"], 0)
        self.assertLessEqual(res["predicted_density_pct"], 100)
        self.assertGreaterEqual(res["predicted_wait_minutes"], 0)
        self.assertIn(res["congestion_level"], ["Low", "Moderate", "High", "Critical"])

    def test_forecast_24h_curve(self):
        payload = ml_app.Forecast24hInput(
            day_of_week=5,
            is_weekend=1,
            festival_tier=3,
            venue_capacity=25000,
            active_gates=10,
            weather_index=0,
        )
        res = ml_app.forecast_24h(payload)
        self.assertEqual(len(res["hourly"]), 24)
        self.assertIn("peak_hour", res)
        self.assertIn("recommended_arrival_hour", res)

    def test_congestion_classification(self):
        self.assertEqual(ml_app.classify_congestion(20), "Low")
        self.assertEqual(ml_app.classify_congestion(50), "Moderate")
        self.assertEqual(ml_app.classify_congestion(75), "High")
        self.assertEqual(ml_app.classify_congestion(90), "Critical")


if __name__ == "__main__":
    unittest.main()
