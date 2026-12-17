import React, { useMemo, useState } from 'react';
import { predictYield, fetchMarketPrices } from '../services/api';
import {
  Calculator, Sprout, IndianRupee, AlertCircle, Droplets, CloudRain,
  Leaf, Thermometer, ShieldAlert, Info, TrendingDown
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const CROPS = [
  { name: 'Rice', type: 'Cereal', season: 'Kharif' },
  { name: 'Wheat', type: 'Cereal', season: 'Rabi' },
  { name: 'Pigeon Pea', type: 'Pulse', season: 'Kharif' },
  { name: 'Black Gram', type: 'Pulse', season: 'Rabi' },
  { name: 'Mustard', type: 'Oilseed', season: 'Rabi' },
  { name: 'Sugarcane', type: 'Cash Crop', season: 'Perennial' },
  { name: 'Tomato', type: 'Vegetable', season: 'Rabi' },
  { name: 'Brinjal', type: 'Vegetable', season: 'Kharif' },
];

const DISTRICTS = [
  'Khordha', 'Cuttack', 'Puri', 'Balasore', 'Sundargarh', 'Ganjam', 'Angul',
  'Bolangir', 'Kalahandi', 'Koraput', 'Bhadrak', 'Dhenkanal', 'Kendrapada',
  'Jagatsinghpur', 'Mayurbhanj', 'Keonjhar', 'Sambalpur', 'Rayagada', 'Nayagarh'
];

const DISEASES = [
  'None', 'Bacterial Leaf Blight', 'Blast', 'Sheath Blight', 'Wilt',
  'Yellow Mosaic', 'Alternaria Blight', 'Red Rot', 'Early Blight', 'Late Blight'
];

const inputClass = 'input-field mt-1 block w-full rounded-lg border-gray-300 shadow-sm p-2 border bg-white';

const YieldPrediction = () => {
  const [formData, setFormData] = useState({
    crop_name: 'Rice', season: 'Kharif', crop_type: 'Cereal', district: 'Khordha',
    soil_nitrogen: 45.2, soil_phosphorus: 18.5, soil_potassium: 32.1,
    soil_ph: 6.8, soil_moisture: 65.5, historical_temperature: 32.5,
    historical_rainfall: 1250, historical_humidity: 78.2, potential_diseases: 'None'
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const rainfallHint = useMemo(() => {
    const rain = Number(formData.historical_rainfall) || 0;
    const crop = formData.crop_name;
    if (crop === 'Rice' && rain < 400) {
      return 'Kharif rice typically needs ~1000–1200 mm. This looks like drought unless the field is fully irrigated.';
    }
    if (rain < 150) {
      return 'Rainfall is extremely low. The model will apply a severe water-stress penalty.';
    }
    return '';
  }, [formData.historical_rainfall, formData.crop_name]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    const numericFields = [
      'soil_nitrogen', 'soil_phosphorus', 'soil_potassium', 'soil_ph',
      'soil_moisture', 'historical_temperature', 'historical_rainfall', 'historical_humidity'
    ];
    setFormData((prev) => {
      const next = {
        ...prev,
        [name]: numericFields.includes(name) ? (value === '' ? '' : parseFloat(value)) : value
      };
      if (name === 'crop_name') {
        const meta = CROPS.find((c) => c.name === value);
        if (meta) {
          next.crop_type = meta.type;
          next.season = meta.season;
        }
      }
      return next;
    });
  };

  const handlePredict = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const payload = {
      ...formData,
      soil_nitrogen: Number(formData.soil_nitrogen) || 0,
      soil_phosphorus: Number(formData.soil_phosphorus) || 0,
      soil_potassium: Number(formData.soil_potassium) || 0,
      soil_ph: Number(formData.soil_ph) || 0,
      soil_moisture: Number(formData.soil_moisture) || 0,
      historical_temperature: Number(formData.historical_temperature) || 0,
      historical_rainfall: Number(formData.historical_rainfall) || 0,
      historical_humidity: Number(formData.historical_humidity) || 0,
    };

    try {
      const yieldResponse = await predictYield(payload);
      const yieldKgPerHa = yieldResponse.predictions.RandomForest;
      const agronomics = yieldResponse.agronomics || {};

      const marketData = await fetchMarketPrices();
      const cropPriceData = marketData.prices.find(
        (p) => p.crop_name.toLowerCase() === payload.crop_name.toLowerCase()
      );

      const pricePerQuintal = cropPriceData ? cropPriceData.price_per_quintal : 2000;
      const quintals = yieldKgPerHa / 100;
      const revenuePerHa = quintals * pricePerQuintal;
      const typical = agronomics.typical_yield_kg_ha || yieldKgPerHa;
      const unstressed = agronomics.unstressed_yield_kg_ha || yieldKgPerHa;

      setResult({
        ...yieldResponse,
        agronomics,
        financials: {
          pricePerQuintal,
          quintals: quintals.toFixed(2),
          revenuePerHa: Math.round(revenuePerHa).toLocaleString('en-IN'),
          revenueRaw: revenuePerHa,
        },
        chartData: [
          { name: 'This forecast', value: yieldKgPerHa, fill: '#16a34a' },
          { name: 'If irrigated', value: unstressed, fill: '#3b82f6' },
          { name: 'Regional Typical', value: typical, fill: '#64748b' },
        ],
      });
    } catch (err) {
      setError('Failed to generate yield prediction. Ensure backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const stress = result?.agronomics || {};
  const stressHigh = (stress.water_stress_score || 0) >= 70;

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4">
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3">
        <div className="flex items-center space-x-3">
          <Calculator className="h-8 w-8 text-green-600" />
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Yield & Revenue Predictor</h1>
            <p className="text-sm text-gray-500">
              Rainfall-aware crop yield forecast across Indian agro-climatic zones. Zero rain no longer produces a full irrigated yield.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card p-6 bg-white shadow rounded-lg">
          <h2 className="text-lg font-semibold text-gray-800 mb-4">Field conditions</h2>
          <form onSubmit={handlePredict} className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Crop</label>
              <select name="crop_name" value={formData.crop_name} onChange={handleInputChange} className={inputClass}>
                {CROPS.map((c) => (
                  <option key={c.name} value={c.name}>{c.name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Season</label>
              <select name="season" value={formData.season} onChange={handleInputChange} className={inputClass}>
                <option>Kharif</option>
                <option>Rabi</option>
                <option>Perennial</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">District</label>
              <select name="district" value={formData.district} onChange={handleInputChange} className={inputClass}>
                {DISTRICTS.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Nitrogen (N) kg/ha</label>
              <input type="number" step="0.1" name="soil_nitrogen" value={formData.soil_nitrogen} onChange={handleInputChange} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Phosphorus (P) kg/ha</label>
              <input type="number" step="0.1" name="soil_phosphorus" value={formData.soil_phosphorus} onChange={handleInputChange} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Potassium (K) kg/ha</label>
              <input type="number" step="0.1" name="soil_potassium" value={formData.soil_potassium} onChange={handleInputChange} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Soil pH</label>
              <input type="number" step="0.1" name="soil_ph" value={formData.soil_ph} onChange={handleInputChange} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Soil moisture (%)</label>
              <input type="number" step="0.1" name="soil_moisture" value={formData.soil_moisture} onChange={handleInputChange} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Seasonal rainfall (mm)</label>
              <input type="number" step="1" min="0" name="historical_rainfall" value={formData.historical_rainfall} onChange={handleInputChange} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Temperature (°C)</label>
              <input type="number" step="0.1" name="historical_temperature" value={formData.historical_temperature} onChange={handleInputChange} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Humidity (%)</label>
              <input type="number" step="0.1" name="historical_humidity" value={formData.historical_humidity} onChange={handleInputChange} className={inputClass} />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Disease pressure</label>
              <select name="potential_diseases" value={formData.potential_diseases} onChange={handleInputChange} className={inputClass}>
                {DISEASES.map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            {rainfallHint && (
              <div className="md:col-span-3 flex items-start gap-2 p-3 rounded-lg bg-amber-50 text-amber-900 text-sm border border-amber-200">
                <CloudRain className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{rainfallHint}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="md:col-span-3 w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-4 rounded-lg transition-colors mt-2"
            >
              {loading ? 'Analyzing agronomic data...' : 'Generate prediction'}
            </button>
          </form>
          {error && (
            <div className="mt-4 p-4 bg-red-50 text-red-700 rounded flex items-center">
              <AlertCircle className="h-5 w-5 mr-2" /> {error}
            </div>
          )}
        </div>

        <div className="card p-6 bg-gray-50 shadow rounded-lg border border-gray-100">
          {!result ? (
            <div className="text-center text-gray-400 py-10">
              <Sprout className="h-16 w-16 mx-auto mb-4 opacity-50" />
              <p>Enter crop and weather parameters to generate a water-stress-aware forecast.</p>
              <p className="text-xs mt-3 text-gray-400">Typical rainfed paddy yield in eastern &amp; central India is ~2.5–3.2 t/ha under normal monsoon.</p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className={`bg-white p-4 rounded shadow-sm border-l-4 ${stressHigh ? 'border-red-500' : 'border-green-500'}`}>
                <p className="text-sm text-gray-500">Predicted yield</p>
                <h3 className="text-3xl font-bold text-gray-900">
                  {result.predictions.RandomForest}
                  <span className="text-lg font-normal text-gray-500"> kg/ha</span>
                </h3>
                <p className="text-xs text-gray-500 mt-1">
                  Range {result.recommendations?.expected_yield_range || '—'}
                </p>
              </div>

              <div className="bg-white p-4 rounded shadow-sm border-l-4 border-blue-500">
                <p className="text-sm text-gray-500">Projected revenue</p>
                <div className="flex items-center text-3xl font-bold text-gray-900">
                  <IndianRupee className="h-6 w-6 mr-1" />
                  {result.financials.revenuePerHa}
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  {result.financials.quintals} quintals/ha × ₹{result.financials.pricePerQuintal}/q
                </p>
              </div>

              <div className={`p-4 rounded-lg border ${stressHigh ? 'bg-red-50 border-red-200' : 'bg-emerald-50 border-emerald-200'}`}>
                <div className="flex items-center justify-between text-sm font-medium">
                  <span className="flex items-center gap-2">
                    <Droplets className="h-4 w-4" />
                    {stress.stress_label || 'Moisture status'}
                  </span>
                  <span>{stress.water_stress_score ?? 0}/100 stress</span>
                </div>
                <div className="h-2 bg-white/80 rounded-full mt-2 overflow-hidden">
                  <div
                    className={`h-full ${stressHigh ? 'bg-red-500' : 'bg-emerald-500'}`}
                    style={{ width: `${Math.min(stress.water_stress_score || 0, 100)}%` }}
                  />
                </div>
                <p className="text-xs mt-2 text-gray-600">
                  Rainfall {stress.rainfall_mm ?? formData.historical_rainfall} mm vs crop need {stress.crop_water_need_mm ?? '—'} mm
                </p>
              </div>

              <div className="h-48 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={result.chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11 }} />
                    <YAxis hide />
                    <Tooltip formatter={(v) => [`${Math.round(v)} kg/ha`, 'Yield']} cursor={{ fill: 'transparent' }} />
                    <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                      {result.chartData.map((entry) => (
                        <Cell key={entry.name} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      </div>

      {result && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="card p-5">
            <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-3">
              <ShieldAlert className="h-5 w-5 text-amber-600" /> Limiting factors
            </h3>
            <ul className="space-y-2 text-sm text-gray-700">
              {(result.limiting_factors || stress.limiting_factors || []).map((item) => (
                <li key={item} className="flex gap-2">
                  <TrendingDown className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="card p-5">
            <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-3">
              <Leaf className="h-5 w-5 text-green-600" /> Advisory
            </h3>
            <p className="text-sm text-gray-700 leading-relaxed">
              {result.recommendations?.irrigation_advice}
            </p>
            <p className="text-sm text-gray-600 mt-3 leading-relaxed">
              {result.recommendations?.best_practices}
            </p>
          </div>
          <div className="card p-5">
            <h3 className="font-semibold text-gray-800 flex items-center gap-2 mb-3">
              <Info className="h-5 w-5 text-blue-600" /> Why this number
            </h3>
            <ul className="text-sm text-gray-700 space-y-2">
              <li className="flex gap-2"><Thermometer className="h-4 w-4 text-blue-500 shrink-0 mt-0.5" /> Model yield before drought cut: {stress.unstressed_yield_kg_ha || '—'} kg/ha</li>
              <li className="flex gap-2"><Sprout className="h-4 w-4 text-green-600 shrink-0 mt-0.5" /> Regional typical {formData.crop_name}: {stress.typical_yield_kg_ha || '—'} kg/ha</li>
              <li className="flex gap-2"><CloudRain className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" /> Effective water (rain + residual moisture): {stress.effective_water_mm || '—'} mm</li>
              <li>Confidence {Math.round((stress.confidence || 0.7) * 100)}% — drought cases are constrained by crop water physics, not only the tree model.</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default YieldPrediction;
