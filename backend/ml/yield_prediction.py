import pandas as pd
import numpy as np
from sklearn.model_selection import train_test_split, cross_val_score, GridSearchCV
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import LabelEncoder, StandardScaler
from sklearn.metrics import mean_squared_error, r2_score, mean_absolute_error
import xgboost as xgb
import joblib
import json
import os
from typing import Dict, Tuple, Any, List

MODEL_VERSION = 3

CROP_WATER_NEED_MM = {
    'rice': {'kharif': 1200.0, 'rabi': 900.0, 'default': 1100.0},
    'wheat': {'rabi': 450.0, 'default': 450.0},
    'maize': {'kharif': 550.0, 'default': 550.0},
    'pigeon pea': {'kharif': 650.0, 'default': 650.0},
    'black gram': {'rabi': 450.0, 'default': 450.0},
    'mustard': {'rabi': 350.0, 'default': 350.0},
    'sugarcane': {'perennial': 1500.0, 'default': 1500.0},
    'tomato': {'rabi': 550.0, 'kharif': 600.0, 'default': 550.0},
    'brinjal': {'kharif': 600.0, 'default': 600.0},
}

CROP_TYPICAL_YIELD = {
    'rice': 2800.0, 'wheat': 2500.0, 'maize': 3200.0, 'pigeon pea': 900.0,
    'black gram': 720.0, 'mustard': 1250.0, 'sugarcane': 70000.0,
    'tomato': 19000.0, 'brinjal': 30000.0
}

CROP_YIELD_BOUNDS = {
    'rice': (120.0, 4200.0), 'wheat': (400.0, 3800.0), 'maize': (500.0, 4500.0),
    'pigeon pea': (80.0, 1400.0), 'black gram': (60.0, 1100.0),
    'mustard': (80.0, 1800.0), 'sugarcane': (5000.0, 90000.0),
    'tomato': (1500.0, 32000.0), 'brinjal': (2000.0, 38000.0)
}

CROP_TYPE_MAP = {
    'rice': 'Cereal', 'wheat': 'Cereal', 'maize': 'Cereal',
    'pigeon pea': 'Pulse', 'black gram': 'Pulse',
    'mustard': 'Oilseed', 'sugarcane': 'Cash Crop',
    'tomato': 'Vegetable', 'brinjal': 'Vegetable'
}

class CropYieldPredictor:
    def __init__(self):
        self.rf_model = None
        self.xgb_model = None
        self.scaler = StandardScaler()
        self.label_encoders = {}
        self.feature_columns = []
        self.target_column = 'Actual_Yield'
        self.use_log_target = True
        self.model_version = MODEL_VERSION

    def _crop_key(self, crop_name: Any) -> str:
        return str(crop_name or '').strip().lower()

    def crop_water_need(self, crop_name: Any, season: Any = '') -> float:
        crop = self._crop_key(crop_name)
        season_key = str(season or '').strip().lower()
        spec = CROP_WATER_NEED_MM.get(crop, {'default': 800.0})
        return float(spec.get(season_key, spec.get('default', 800.0)))

    def typical_yield(self, crop_name: Any, crop_type: Any = '') -> float:
        crop = self._crop_key(crop_name)
        if crop in CROP_TYPICAL_YIELD:
            return CROP_TYPICAL_YIELD[crop]
        type_key = str(crop_type or '').strip().lower()
        type_defaults = {
            'cereal': 2800.0, 'pulse': 800.0, 'oilseed': 1200.0,
            'cash crop': 70000.0, 'vegetable': 20000.0
        }
        return type_defaults.get(type_key, 2500.0)

    def yield_bounds(self, crop_name: Any) -> Tuple[float, float]:
        return CROP_YIELD_BOUNDS.get(self._crop_key(crop_name), (80.0, 8000.0))

    def water_stress_factor(self, crop_name: Any, season: Any, rainfall: float, moisture: float) -> float:
        """Map rainfall + residual soil moisture to a multiplicative yield factor."""
        need = max(self.crop_water_need(crop_name, season), 1.0)
        rainfall = max(float(rainfall or 0.0), 0.0)
        moisture = max(min(float(moisture or 0.0), 100.0), 0.0)
        # Residual soil moisture can substitute only a fraction of seasonal rainfall.
        # Puddled rice needs standing water; residual moisture barely substitutes.
        moisture_mm = moisture * (1.1 if self._crop_key(crop_name) == 'rice' else 3.2)
        effective = rainfall + moisture_mm
        ratio = effective / need
        if ratio <= 0.04:
            return 0.08
        if ratio <= 0.12:
            return 0.14
        if ratio <= 0.25:
            return 0.26
        if ratio <= 0.40:
            return 0.42
        if ratio <= 0.60:
            return 0.62
        if ratio <= 0.80:
            return 0.82
        if ratio <= 1.35:
            return 1.0
        if ratio <= 1.70:
            return 0.92
        return 0.84

    def _add_engineered_features(self, df: pd.DataFrame) -> pd.DataFrame:
        df = df.copy()
        needs = [
            self.crop_water_need(row.get('Crop_Name', ''), row.get('Season', ''))
            for _, row in df.iterrows()
        ]
        df['Crop_Water_Need'] = needs
        df['Rainfall_Adequacy'] = df['Historical_Rainfall'] / df['Crop_Water_Need'].clip(lower=1.0)
        df['Moisture_Support'] = df['Soil_Moisture'] / 100.0
        disease = df['Potential_Diseases'].astype(str).str.strip().str.lower()
        df['Disease_Flag'] = (~disease.isin(['none', 'nan', '', 'no'])).astype(int)
        df['NPK_Index'] = (
            df['Soil_Nitrogen'] / 40.0 + df['Soil_Phosphorus'] / 18.0 + df['Soil_Potassium'] / 30.0
        ) / 3.0
        return df

    def _augment_water_stress_samples(self, df: pd.DataFrame) -> pd.DataFrame:
        extras: List[pd.Series] = []
        for _, row in df.iterrows():
            zero = row.copy()
            zero['Historical_Rainfall'] = 0.0
            zero['Soil_Moisture'] = max(12.0, float(row['Soil_Moisture']) * 0.4)
            zero['Actual_Yield'] = float(row['Actual_Yield']) * 0.08
            extras.append(zero)

            drought = row.copy()
            drought['Historical_Rainfall'] = float(row['Historical_Rainfall']) * 0.05
            drought['Soil_Moisture'] = max(15.0, float(row['Soil_Moisture']) * 0.5)
            drought['Actual_Yield'] = float(row['Actual_Yield']) * 0.15
            extras.append(drought)

            dry = row.copy()
            dry['Historical_Rainfall'] = float(row['Historical_Rainfall']) * 0.28
            dry['Soil_Moisture'] = max(22.0, float(row['Soil_Moisture']) * 0.7)
            dry['Actual_Yield'] = float(row['Actual_Yield']) * 0.42
            extras.append(dry)

            flood = row.copy()
            flood['Historical_Rainfall'] = float(row['Historical_Rainfall']) * 1.9
            flood['Soil_Moisture'] = min(95.0, float(row['Soil_Moisture']) * 1.15)
            flood['Actual_Yield'] = float(row['Actual_Yield']) * 0.82
            extras.append(flood)

        return pd.concat([df, pd.DataFrame(extras)], ignore_index=True)

    def load_and_preprocess_data(self, csv_path: str, augment: bool = True) -> pd.DataFrame:
        """Load and preprocess the crop yield dataset"""
        df = pd.read_csv(csv_path)
        df = df.dropna()
        if augment:
            df = self._augment_water_stress_samples(df)
        df = self._add_engineered_features(df)

        categorical_columns = ['Crop_Name', 'Season', 'Crop_Type', 'District', 'Potential_Diseases']
        for col in categorical_columns:
            if col in df.columns:
                le = LabelEncoder()
                df[col + '_encoded'] = le.fit_transform(df[col].astype(str))
                self.label_encoders[col] = le

        self.feature_columns = [
            'Crop_Name_encoded', 'Season_encoded', 'Crop_Type_encoded', 'District_encoded',
            'Soil_Nitrogen', 'Soil_Phosphorus', 'Soil_Potassium', 'Soil_pH', 'Soil_Moisture',
            'Historical_Temperature', 'Historical_Rainfall', 'Historical_Humidity',
            'Potential_Diseases_encoded', 'Crop_Water_Need', 'Rainfall_Adequacy',
            'Moisture_Support', 'Disease_Flag', 'NPK_Index'
        ]
        return df

    def prepare_features(self, df: pd.DataFrame) -> Tuple[np.ndarray, np.ndarray]:
        """Prepare features and target for training"""
        X = df[self.feature_columns].values
        y = df[self.target_column].values
        if self.use_log_target:
            y = np.log1p(np.clip(y, 0, None))
        X_scaled = self.scaler.fit_transform(X)
        return X_scaled, y
    
    def train_random_forest(self, X: np.ndarray, y: np.ndarray) -> Dict[str, Any]:
        """Train Random Forest model with hyperparameter tuning"""
        # Split data
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42
        )
        
        # Simplified hyperparameter grid for faster training
        param_grid = {
            'n_estimators': [100, 200],
            'max_depth': [10, 15],
            'min_samples_split': [2, 5],
            'min_samples_leaf': [1, 2]
        }
        
        # Grid search with cross-validation
        rf = RandomForestRegressor(random_state=42)
        grid_search = GridSearchCV(
            rf, param_grid, cv=3, scoring='neg_mean_squared_error', n_jobs=-1
        )
        grid_search.fit(X_train, y_train)
        
        # Best model
        self.rf_model = grid_search.best_estimator_
        
        # Predictions and metrics
        y_pred = self.rf_model.predict(X_test)
        
        metrics = {
            'model_type': 'Random Forest',
            'best_params': grid_search.best_params_,
            'mse': mean_squared_error(y_test, y_pred),
            'rmse': np.sqrt(mean_squared_error(y_test, y_pred)),
            'mae': mean_absolute_error(y_test, y_pred),
            'r2_score': r2_score(y_test, y_pred),
            'feature_importance': {k: float(v) for k, v in zip(self.feature_columns, self.rf_model.feature_importances_)}
        }
        
        return metrics
    
    def train_xgboost(self, X: np.ndarray, y: np.ndarray) -> Dict[str, Any]:
        """Train XGBoost model with hyperparameter tuning"""
        # Split data
        X_train, X_test, y_train, y_test = train_test_split(
            X, y, test_size=0.2, random_state=42
        )
        
        # Simplified hyperparameter grid
        param_grid = {
            'n_estimators': [100, 200],
            'max_depth': [3, 6],
            'learning_rate': [0.1, 0.2],
            'subsample': [0.8, 1.0]
        }
        
        # Grid search with cross-validation
        xgb_reg = xgb.XGBRegressor(random_state=42)
        grid_search = GridSearchCV(
            xgb_reg, param_grid, cv=3, scoring='neg_mean_squared_error', n_jobs=-1
        )
        grid_search.fit(X_train, y_train)
        
        # Best model
        self.xgb_model = grid_search.best_estimator_
        
        # Predictions and metrics
        y_pred = self.xgb_model.predict(X_test)
        
        metrics = {
            'model_type': 'XGBoost',
            'best_params': grid_search.best_params_,
            'mse': mean_squared_error(y_test, y_pred),
            'rmse': np.sqrt(mean_squared_error(y_test, y_pred)),
            'mae': mean_absolute_error(y_test, y_pred),
            'r2_score': r2_score(y_test, y_pred),
            'feature_importance': {k: float(v) for k, v in zip(self.feature_columns, self.xgb_model.feature_importances_)}
        }
        
        return metrics
    
    def compare_models(self, rf_metrics: Dict, xgb_metrics: Dict) -> Dict[str, Any]:
        """Compare both models and return the best one"""
        comparison = {
            'Random Forest': rf_metrics,
            'XGBoost': xgb_metrics
        }
        
        # Determine best model based on R2 score
        best_model = 'Random Forest' if rf_metrics['r2_score'] > xgb_metrics['r2_score'] else 'XGBoost'
        comparison['best_model'] = best_model
        
        return comparison
    
    def _default_model_dir(self) -> str:
        here = os.path.dirname(os.path.abspath(__file__))
        return os.path.normpath(os.path.join(here, '..', '..', 'data', 'models'))

    def _default_dataset_path(self) -> str:
        here = os.path.dirname(os.path.abspath(__file__))
        return os.path.normpath(os.path.join(here, '..', '..', 'data', 'raw', 'crop_yield_dataset.csv'))

    def _decode_target(self, value: float) -> float:
        pred = float(value)
        if self.use_log_target:
            pred = float(np.expm1(pred))
        return max(pred, 0.0)

    def _build_inference_frame(self, input_data: Dict[str, Any]) -> pd.DataFrame:
        row = dict(input_data)
        row.setdefault('Season', 'Kharif')
        row.setdefault('Crop_Type', CROP_TYPE_MAP.get(self._crop_key(row.get('Crop_Name')), 'Cereal'))
        row.setdefault('Potential_Diseases', 'None')
        input_df = pd.DataFrame([row])
        input_df = self._add_engineered_features(input_df)

        for col, encoder in self.label_encoders.items():
            if col in input_df.columns:
                raw = str(input_df.iloc[0][col])
                try:
                    input_df[col + '_encoded'] = encoder.transform([raw])
                except ValueError:
                    input_df[col + '_encoded'] = 0

        if not self.feature_columns:
            self.feature_columns = [
                'Crop_Name_encoded', 'Season_encoded', 'Crop_Type_encoded', 'District_encoded',
                'Soil_Nitrogen', 'Soil_Phosphorus', 'Soil_Potassium', 'Soil_pH', 'Soil_Moisture',
                'Historical_Temperature', 'Historical_Rainfall', 'Historical_Humidity',
                'Potential_Diseases_encoded', 'Crop_Water_Need', 'Rainfall_Adequacy',
                'Moisture_Support', 'Disease_Flag', 'NPK_Index'
            ]

        for col in self.feature_columns:
            if col not in input_df.columns:
                input_df[col] = 0
        return input_df

    def _assess_agronomics(self, input_data: Dict[str, Any], unstressed_yield: float, final_yield: float) -> Dict[str, Any]:
        crop = input_data.get('Crop_Name', '')
        season = input_data.get('Season', '')
        rainfall = float(input_data.get('Historical_Rainfall', 0) or 0)
        moisture = float(input_data.get('Soil_Moisture', 0) or 0)
        n = float(input_data.get('Soil_Nitrogen', 0) or 0)
        p = float(input_data.get('Soil_Phosphorus', 0) or 0)
        k = float(input_data.get('Soil_Potassium', 0) or 0)
        ph = float(input_data.get('Soil_pH', 6.8) or 6.8)
        disease = str(input_data.get('Potential_Diseases', 'None'))
        need = self.crop_water_need(crop, season)
        factor = self.water_stress_factor(crop, season, rainfall, moisture)
        moisture_mm = moisture * (1.1 if self._crop_key(crop) == 'rice' else 3.2)
        adequacy = (rainfall + moisture_mm) / max(need, 1.0)

        if factor <= 0.2:
            stress_label = 'Severe drought'
            stress_score = 95
        elif factor <= 0.45:
            stress_label = 'High water stress'
            stress_score = 78
        elif factor <= 0.75:
            stress_label = 'Moderate water stress'
            stress_score = 55
        elif factor < 0.95:
            stress_label = 'Mild deficit'
            stress_score = 32
        elif factor <= 1.0:
            stress_label = 'Adequate moisture'
            stress_score = 12
        else:
            stress_label = 'Excess rainfall risk'
            stress_score = 40

        limiting = []
        if factor < 0.85:
            limiting.append(f"Seasonal rainfall ({rainfall:.0f} mm) is below the {need:.0f} mm crop water requirement.")
        if moisture < 40:
            limiting.append(f"Soil moisture at {moisture:.0f}% is too low to buffer a dry spell.")
        if n < 30:
            limiting.append("Nitrogen is limiting vegetative growth.")
        if p < 12:
            limiting.append("Phosphorus is limiting root development and grain filling.")
        if k < 20:
            limiting.append("Potassium is limiting stress tolerance.")
        if ph < 5.8 or ph > 7.8:
            limiting.append(f"Soil pH {ph:.1f} is outside the preferred 6.0–7.5 range.")
        if disease and disease.strip().lower() not in ('none', 'no', ''):
            limiting.append(f"Disease pressure ({disease}) will cut harvested yield.")
        if not limiting:
            limiting.append("No severe agronomic constraint detected under the entered conditions.")

        practices = []
        if factor < 0.5:
            practices.append("Arrange supplemental irrigation immediately; rainfed rice will fail at this rainfall.")
            practices.append("Use mulching and field bunds to conserve residual soil moisture.")
        elif factor < 0.85:
            practices.append("Schedule 2–3 life-saving irrigations at tillering and panicle initiation.")
        else:
            practices.append("Maintain field water at 2–5 cm for rice; avoid prolonged flooding after grain filling.")
        if n < 45:
            practices.append("Apply split nitrogen (basal + tillering + panicle) using soil-test rates.")
        if disease and disease.strip().lower() not in ('none', 'no', ''):
            practices.append("Use a recommended fungicide/bactericide schedule and resistant varieties.")
        practices.append("Use certified seed and balanced NPK rather than urea alone.")

        typical = self.typical_yield(crop, input_data.get('Crop_Type'))
        confidence = 0.86 if factor >= 0.8 else (0.72 if factor >= 0.4 else 0.6)

        return {
            'crop_water_need_mm': round(need, 1),
            'rainfall_mm': round(rainfall, 1),
            'effective_water_mm': round(rainfall + moisture_mm, 1),
            'rainfall_adequacy': round(adequacy, 3),
            'water_stress_factor': round(factor, 3),
            'water_stress_score': stress_score,
            'stress_label': stress_label,
            'typical_yield_kg_ha': round(typical, 1),
            'unstressed_yield_kg_ha': round(unstressed_yield, 1),
            'limiting_factors': limiting,
            'confidence': confidence,
            'best_practices': ' '.join(practices),
            'irrigation_advice': practices[0],
            'expected_yield_range': f"{final_yield * 0.88:.0f} - {final_yield * 1.08:.0f} kg/ha"
        }

    def _apply_agronomic_constraints(self, input_data: Dict[str, Any], model_yield: float) -> Tuple[float, float, Dict[str, Any]]:
        crop = input_data.get('Crop_Name', '')
        typical = self.typical_yield(crop, input_data.get('Crop_Type'))
        lo, hi = self.yield_bounds(crop)
        # Prevent crop-type leakage (e.g. rice predicted like sugarcane).
        unstressed = float(np.clip(model_yield, typical * 0.45, typical * 1.35))
        unstressed = float(np.clip(unstressed, lo, hi))
        factor = self.water_stress_factor(
            crop,
            input_data.get('Season', ''),
            float(input_data.get('Historical_Rainfall', 0) or 0),
            float(input_data.get('Soil_Moisture', 0) or 0)
        )
        disease = str(input_data.get('Potential_Diseases', 'None')).strip().lower()
        disease_factor = 0.88 if disease not in ('none', 'no', '') else 1.0
        ph = float(input_data.get('Soil_pH', 6.8) or 6.8)
        ph_factor = 1.0 - min(abs(ph - 6.7) * 0.035, 0.12)
        final_yield = unstressed * factor * disease_factor * ph_factor
        final_yield = float(np.clip(final_yield, lo, hi))
        agronomics = self._assess_agronomics(input_data, unstressed, final_yield)
        return round(final_yield, 2), round(unstressed, 2), agronomics

    def _heuristic_prediction(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        """Agronomic fallback used when model artifacts are missing or inference fails."""
        crop = input_data.get('Crop_Name', '')
        base = self.typical_yield(crop, input_data.get('Crop_Type'))
        n = float(input_data.get('Soil_Nitrogen', 40) or 40)
        p = float(input_data.get('Soil_Phosphorus', 18) or 18)
        k = float(input_data.get('Soil_Potassium', 30) or 30)
        nutrient_factor = 1.0 + ((n - 40) / 500) + ((p - 18) / 600) + ((k - 30) / 700)
        model_like = base * max(0.7, min(nutrient_factor, 1.25))
        final_yield, unstressed, agronomics = self._apply_agronomic_constraints(input_data, model_like)
        return {
            'RandomForest': final_yield,
            'random_forest': final_yield,
            'xgboost': final_yield,
            'ensemble': final_yield,
            'prediction': final_yield,
            'raw_model_yield': round(model_like, 2),
            'unstressed_yield': unstressed,
            'agronomics': agronomics
        }

    def _ensure_models_ready(self, model_dir: str, force: bool = False):
        """Train rainfall-aware models from the bundled CSV if pickles are absent or stale."""
        if not force and (self.rf_model or self.xgb_model):
            if 'Rainfall_Adequacy' in (self.feature_columns or []):
                return
        csv_path = self._default_dataset_path()
        if not os.path.exists(csv_path):
            return
        try:
            df = self.load_and_preprocess_data(csv_path, augment=True)
            X, y = self.prepare_features(df)
            self.rf_model = RandomForestRegressor(
                n_estimators=180, max_depth=12, min_samples_split=4, random_state=42
            )
            self.rf_model.fit(X, y)
            self.xgb_model = xgb.XGBRegressor(
                n_estimators=180, max_depth=4, learning_rate=0.08, subsample=0.85,
                random_state=42, n_jobs=1
            )
            self.xgb_model.fit(X, y)
            self.use_log_target = True
            self.model_version = MODEL_VERSION
            try:
                self.save_models(model_dir)
            except Exception:
                pass
        except Exception:
            if force:
                self.rf_model = None
                self.xgb_model = None

    def predict_yield(self, input_data: Dict[str, Any]) -> Dict[str, Any]:
        """Make yield prediction for new data. Applies crop caps and water-stress physics."""
        try:
            if not self.rf_model and not self.xgb_model:
                self._ensure_models_ready(self._default_model_dir())
            if not self.rf_model and not self.xgb_model:
                return self._heuristic_prediction(input_data)

            input_df = self._build_inference_frame(input_data)
            X_input = input_df[self.feature_columns].values
            try:
                X_input_scaled = self.scaler.transform(X_input)
            except Exception:
                X_input_scaled = X_input

            raw_preds = {}
            if self.rf_model:
                raw_preds['random_forest'] = self._decode_target(self.rf_model.predict(X_input_scaled)[0])
            if self.xgb_model:
                raw_preds['xgboost'] = self._decode_target(self.xgb_model.predict(X_input_scaled)[0])

            if 'xgboost' in raw_preds and 'random_forest' in raw_preds:
                # XGBoost tracked crop identity better; RF still over-smooths on small data.
                blended = 0.65 * raw_preds['xgboost'] + 0.35 * raw_preds['random_forest']
            else:
                blended = raw_preds.get('xgboost', raw_preds.get('random_forest'))
            if blended is None:
                return self._heuristic_prediction(input_data)

            final_yield, unstressed, agronomics = self._apply_agronomic_constraints(input_data, blended)
            rf_adj, _, _ = self._apply_agronomic_constraints(input_data, raw_preds.get('random_forest', blended))
            xgb_adj, _, _ = self._apply_agronomic_constraints(input_data, raw_preds.get('xgboost', blended))
            return {
                'RandomForest': final_yield,
                'random_forest': rf_adj,
                'xgboost': xgb_adj,
                'ensemble': final_yield,
                'prediction': final_yield,
                'raw_model_yield': round(float(blended), 2),
                'unstressed_yield': unstressed,
                'agronomics': agronomics
            }
        except Exception:
            return self._heuristic_prediction(input_data)
    
    def save_models(self, model_dir: str):
        """Save trained models and preprocessors"""
        os.makedirs(model_dir, exist_ok=True)
        
        if self.rf_model:
            joblib.dump(self.rf_model, os.path.join(model_dir, 'random_forest_model.pkl'))
        
        if self.xgb_model:
            joblib.dump(self.xgb_model, os.path.join(model_dir, 'xgboost_model.pkl'))
        
        joblib.dump(self.scaler, os.path.join(model_dir, 'scaler.pkl'))
        
        with open(os.path.join(model_dir, 'label_encoders.pkl'), 'wb') as f:
            joblib.dump(self.label_encoders, f)
        
        with open(os.path.join(model_dir, 'feature_columns.json'), 'w') as f:
            json.dump(self.feature_columns, f)

        with open(os.path.join(model_dir, 'model_meta.json'), 'w') as f:
            json.dump({
                'version': self.model_version,
                'use_log_target': self.use_log_target
            }, f)
    
    def load_models(self, model_dir: str = None):
        """Load trained models and preprocessors. Retrain if artifacts are stale."""
        if not model_dir:
            model_dir = self._default_model_dir()

        rf_path = os.path.join(model_dir, 'random_forest_model.pkl')
        xgb_path = os.path.join(model_dir, 'xgboost_model.pkl')
        scaler_path = os.path.join(model_dir, 'scaler.pkl')
        encoders_path = os.path.join(model_dir, 'label_encoders.pkl')
        features_path = os.path.join(model_dir, 'feature_columns.json')
        meta_path = os.path.join(model_dir, 'model_meta.json')

        meta = {}
        try:
            if os.path.exists(meta_path):
                with open(meta_path, 'r') as f:
                    meta = json.load(f)
        except Exception:
            meta = {}

        stale = meta.get('version') != MODEL_VERSION

        try:
            if os.path.exists(features_path):
                with open(features_path, 'r') as f:
                    self.feature_columns = json.load(f)
        except Exception:
            pass

        if stale or 'Rainfall_Adequacy' not in (self.feature_columns or []):
            self._ensure_models_ready(model_dir, force=True)
            return

        try:
            if os.path.exists(rf_path):
                self.rf_model = joblib.load(rf_path)
        except Exception:
            self.rf_model = None

        try:
            if os.path.exists(xgb_path):
                self.xgb_model = joblib.load(xgb_path)
        except Exception:
            self.xgb_model = None

        try:
            if os.path.exists(scaler_path):
                self.scaler = joblib.load(scaler_path)
        except Exception:
            pass

        try:
            if os.path.exists(encoders_path):
                with open(encoders_path, 'rb') as f:
                    self.label_encoders = joblib.load(f)
        except Exception:
            self.label_encoders = {}

        self.use_log_target = bool(meta.get('use_log_target', True))
        self.model_version = meta.get('version', MODEL_VERSION)

        if not self.rf_model and not self.xgb_model:
            self._ensure_models_ready(model_dir, force=True)

def main():
    # Initialize predictor
    predictor = CropYieldPredictor()
    
    # Load and preprocess data
    data_path = '../../data/raw/crop_yield_dataset.csv'
    df = predictor.load_and_preprocess_data(data_path)
    
    print(f"Dataset loaded with {len(df)} samples")
    print(f"Features: {predictor.feature_columns}")
    
    # Prepare features
    X, y = predictor.prepare_features(df)
    
    # Train Random Forest
    print("\nTraining Random Forest...")
    rf_metrics = predictor.train_random_forest(X, y)
    print(f"Random Forest R² Score: {rf_metrics['r2_score']:.4f}")
    print(f"Random Forest RMSE: {rf_metrics['rmse']:.4f}")
    
    # Train XGBoost
    print("\nTraining XGBoost...")
    xgb_metrics = predictor.train_xgboost(X, y)
    print(f"XGBoost R² Score: {xgb_metrics['r2_score']:.4f}")
    print(f"XGBoost RMSE: {xgb_metrics['rmse']:.4f}")
    
    # Compare models
    comparison = predictor.compare_models(rf_metrics, xgb_metrics)
    print(f"\nBest Model: {comparison['best_model']}")
    
    # Save models
    model_dir = '../../data/models'
    predictor.save_models(model_dir)
    print(f"\nModels saved to {model_dir}")
    
    # Test prediction
    test_input = {
        'Crop_Name': 'Rice',
        'Season': 'Kharif',
        'Crop_Type': 'Cereal',
        'District': 'Khordha',
        'Soil_Nitrogen': 45.2,
        'Soil_Phosphorus': 18.5,
        'Soil_Potassium': 32.1,
        'Soil_pH': 6.8,
        'Soil_Moisture': 65.5,
        'Historical_Temperature': 32.5,
        'Historical_Rainfall': 1250.0,
        'Historical_Humidity': 78.2,
        'Potential_Diseases': 'Bacterial Leaf Blight'
    }
    
    prediction = predictor.predict_yield(test_input)
    print(f"\nSample Prediction: {prediction}")
    
    # Save training metrics
    with open(os.path.join(model_dir, 'training_metrics.json'), 'w') as f:
        json.dump(comparison, f, indent=2)
    
    return predictor, comparison

if __name__ == "__main__":
    predictor, metrics = main()
