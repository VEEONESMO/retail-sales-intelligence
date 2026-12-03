from datetime import date, timedelta
import os
import joblib
import numpy as np
import pandas as pd


def resolve_model_path() -> str:
  base_dir = os.path.dirname(os.path.abspath(__file__))
  candidates = [
      os.path.join(base_dir, "..", "ml", "models", "sales_forecast_model.joblib"),
      os.path.join(base_dir, "ml", "models", "sales_forecast_model.joblib"),
      os.path.join(base_dir, "sales_forecast_model.joblib"),
  ]
  for path in candidates:
    norm = os.path.normpath(path)
    if os.path.exists(norm):
      return norm
  return os.path.normpath(candidates[0])


class SalesForecastService:

  def __init__(self, model_path: str | None = None):
    self.model_path = model_path or resolve_model_path()
    self.model = None
    self.features = [
        "store",
        "item",
        "year",
        "month",
        "day",
        "dayofweek",
        "is_weekend",
        "lag_1",
        "lag_7",
        "lag_14",
        "rolling_mean_7",
    ]
    self.model_name = "Fallback Heuristic"
    self.load_model()

  def load_model(self):
    if os.path.exists(self.model_path):
      bundle = joblib.load(self.model_path)
      if isinstance(bundle, dict):
        self.model = bundle.get("model")
        self.features = bundle.get("features", self.features)
        self.model_name = bundle.get("model_name", "Trained ML Model")
      else:
        self.model = bundle
        self.model_name = "Trained ML Model"

  def is_ready(self) -> bool:
    return self.model is not None

  def predict_next_days(
      self,
      store_id: int,
      item_code: int,
      history_rows: list[dict],
      days: int = 7,
      start_date: date | None = None,
  ):
    """
        history_rows: list of dicts ordered chronologically with keys {'date': 'YYYY-MM-DD', 'quantity_sold': int}
        """
    days = max(1, min(int(days), 60))
    sales_series = [float(r["quantity_sold"]) for r in history_rows]

    # Hakikisha tuna angalau siku 14 za historia kwa ajili ya lag_14 na rolling_mean_7
    while len(sales_series) < 14:
      fallback_val = sales_series[-1] if sales_series else 15.0
      sales_series.insert(0, fallback_val)

    if start_date is None:
      if history_rows:
        last_dt = date.fromisoformat(str(history_rows[-1]["date"])[:10])
        current_dt = last_dt + timedelta(days=1)
      else:
        current_dt = date.today() + timedelta(days=1)
    else:
      current_dt = start_date

    forecasts = []
    for _ in range(days):
      lag_1 = sales_series[-1]
      lag_7 = sales_series[-7]
      lag_14 = sales_series[-14]
      rolling_mean_7 = float(np.mean(sales_series[-7:]))

      row_dict = {
          "store": int(store_id),
          "item": int(item_code),
          "year": current_dt.year,
          "month": current_dt.month,
          "day": current_dt.day,
          "dayofweek": current_dt.weekday(),
          "is_weekend": 1 if current_dt.weekday() >= 5 else 0,
          "lag_1": lag_1,
          "lag_7": lag_7,
          "lag_14": lag_14,
          "rolling_mean_7": rolling_mean_7,
      }

      if self.model is not None:
        X_input = pd.DataFrame([row_dict])[self.features]
        pred_val = float(self.model.predict(X_input)[0])
      else:
        pred_val = 0.5 * lag_1 + 0.3 * lag_7 + 0.2 * rolling_mean_7

      pred_units = max(0, int(round(pred_val)))
      forecasts.append({
          "date": current_dt.isoformat(),
          "store_id": int(store_id),
          "item_code": int(item_code),
          "predicted_sales": pred_units,
      })

      sales_series.append(float(pred_units))
      current_dt += timedelta(days=1)

    return forecasts