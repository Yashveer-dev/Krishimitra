import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CloudRain,
  Droplets,
  IndianRupee,
  Info,
  Leaf,
  RefreshCw,
  ShieldAlert,
  Sprout,
  Thermometer,
  TrendingDown,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  fetchMarketPrices,
  fetchSoilHealth,
  fetchWeatherData,
  predictYield,
} from '../services/api';
import { useFarm } from '../context/FarmContext';

const CROPS = [
  { name: 'Rice', type: 'Cereal', season: 'Kharif', defaultRain: 1150 },
  { name: 'Wheat', type: 'Cereal', season: 'Rabi', defaultRain: 450 },
  { name: 'Maize', type: 'Cereal', season: 'Kharif', defaultRain: 600 },
  { name: 'Pigeon Pea', type: 'Pulse', season: 'Kharif', defaultRain: 680 },
  { name: 'Black Gram', type: 'Pulse', season: 'Rabi', defaultRain: 460 },
  { name: 'Mustard', type: 'Oilseed', season: 'Rabi', defaultRain: 380 },
  { name: 'Sugarcane', type: 'Cash Crop', season: 'Perennial', defaultRain: 1450 },
  { name: 'Tomato', type: 'Vegetable', season: 'Rabi', defaultRain: 580 },
  { name: 'Brinjal', type: 'Vegetable', season: 'Kharif', defaultRain: 620 },
];

const DISEASES = ['None', 'Blast', 'Bacterial Leaf Blight', 'Rust', 'Yellow Mosaic Virus', 'Early Blight'];

// Conversion to Hectares: 1 Ha = 2.47105 Acres ≈ 3.95 Bigha (standard northern Gangetic pucca bigha)
const AREA_TO_HA = {
  acres: 0.404686,
  hectares: 1,
  bigha: 0.2529,
};

const YieldPrediction = () => {
  const { allDistricts, selectedDistrict, selectedState, selectDistrictById } = useFarm();

  const [landSize, setLandSize] = useState(2.5);
  const [landUnit, setLandUnit] = useState('acres');

  const [formData, setFormData] = useState({
    crop_name: 'Rice',
    season: 'Kharif',
    crop_type: 'Cereal',
    district: selectedDistrict?.name || 'Deoria',
    soil_nitrogen: 49.5,
    soil_phosphorus: 22.8,
    soil_potassium: 39.0,
    soil_ph: 7.2,
    soil_moisture: 67.0,
    historical_temperature: 29.5,
    historical_rainfall: 1150,
    historical_humidity: 72.0,
    potential_diseases: 'None',
  });

  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  // Auto-populate soil & live weather whenever the global farm district changes
  useEffect(() => {
    if (!selectedDistrict) return;
    let active = true;
    Promise.all([
      fetchSoilHealth(selectedDistrict.id).catch(() => null),
      fetchWeatherData(selectedDistrict.id).catch(() => null),
    ]).then(([soilRes, weatherRes]) => {
      if (!active) return;
      const s = soilRes?.soil_health || selectedDistrict.soil || {};
      const w = weatherRes?.weather || {};
      setFormData((prev) => ({
        ...prev,
        district: selectedDistrict.name,
        soil_nitrogen: s.nitrogen ?? prev.soil_nitrogen,
        soil_phosphorus: s.phosphorus ?? prev.soil_phosphorus,
        soil_potassium: s.potassium ?? prev.soil_potassium,
        soil_ph: s.ph ?? prev.soil_ph,
        soil_moisture: s.moisture_percentage ?? s.moisture ?? prev.soil_moisture,
        historical_temperature: w.temperature ?? prev.historical_temperature,
        historical_humidity: w.humidity ?? prev.historical_humidity,
      }));
    });
    return () => {
      active = false;
    };
  }, [selectedDistrict]);

  const rainfallHint = useMemo(() => {
    const rain = Number(formData.historical_rainfall) || 0;
    if (formData.crop_name === 'Rice' && rain < 400) {
      return 'Kharif rice normally requires ~1000–1200 mm seasonal water. Below 400 mm triggers drought loss unless canal or borewell irrigated.';
    }
    if (rain < 150) {
      return 'Seasonal water input is very low. The agronomic physics gate will apply a severe moisture-stress penalty.';
    }
    return '';
  }, [formData.historical_rainfall, formData.crop_name]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    if (name === 'district_id') {
      selectDistrictById(value);
      return;
    }
    const numericFields = [
      'soil_nitrogen',
      'soil_phosphorus',
      'soil_potassium',
      'soil_ph',
      'soil_moisture',
      'historical_temperature',
      'historical_rainfall',
      'historical_humidity',
    ];
    setFormData((prev) => {
      const next = {
        ...prev,
        [name]: numericFields.includes(name) ? (value === '' ? '' : parseFloat(value)) : value,
      };
      if (name === 'crop_name') {
        const meta = CROPS.find((c) => c.name === value);
        if (meta) {
          next.crop_type = meta.type;
          next.season = meta.season;
          next.historical_rainfall = meta.defaultRain;
        }
      }
      return next;
    });
  };

  const handlePredict = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');

    const payload = {
      ...formData,
      soil_nitrogen: Number(formData.soil_nitrogen) || 0,
      soil_phosphorus: Number(formData.soil_phosphorus) || 0,
      soil_potassium: Number(formData.soil_potassium) || 0,
      soil_ph: Number(formData.soil_ph) || 6.8,
      soil_moisture: Number(formData.soil_moisture) || 0,
      historical_temperature: Number(formData.historical_temperature) || 28,
      historical_rainfall: Number(formData.historical_rainfall) || 0,
      historical_humidity: Number(formData.historical_humidity) || 65,
    };

    try {
      const yieldResponse = await predictYield(payload);
      const yieldKgPerHa =
        yieldResponse.predictions.ensemble || yieldResponse.predictions.RandomForest;
      const agronomics = yieldResponse.agronomics || {};

      const marketData = await fetchMarketPrices();
      const cropPriceData = (marketData?.prices || []).find(
        (p) => p.crop_name.toLowerCase() === payload.crop_name.toLowerCase()
      );

      const pricePerQuintal = cropPriceData ? cropPriceData.price_per_quintal : 2300;
      const quintalsPerHa = yieldKgPerHa / 100;
      const revenuePerHa = quintalsPerHa * pricePerQuintal;
      const typical = agronomics.typical_yield_kg_ha || yieldKgPerHa;
      const unstressed = agronomics.unstressed_yield_kg_ha || yieldKgPerHa;

      setResult({
        ...yieldResponse,
        yieldKgPerHa,
        agronomics,
        financials: {
          pricePerQuintal,
          quintalsPerHa,
          revenuePerHa,
        },
        chartData: [
          { name: 'Your Forecast', value: yieldKgPerHa, fill: '#146C43' },
          { name: 'Full Irrigation', value: unstressed, fill: '#122017' },
          { name: 'Regional Avg', value: typical, fill: '#B45309' },
        ],
      });
    } catch {
      setError('Could not compute yield forecast. Please check soil pH (3.5–10.0) and numeric fields.');
    } finally {
      setLoading(false);
    }
  };

  const farmHectares = Math.max(0.1, (Number(landSize) || 1) * (AREA_TO_HA[landUnit] || 1));
  const stress = result?.agronomics || {};
  const stressHigh = (stress.water_stress_score || 0) >= 65;

  const totalFarmQuintals = result
    ? (result.financials.quintalsPerHa * farmHectares).toFixed(1)
    : null;
  const totalFarmIncome = result
    ? Math.round(result.financials.revenuePerHa * farmHectares).toLocaleString('en-IN')
    : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-canopy">
            Harvest Yield &amp; Mandi Income Calculator
          </h1>
          <p className="text-sm text-canopy-muted mt-1">
            Water-stress-aware crop yield forecast synced with{' '}
            <strong className="text-canopy">
              {selectedDistrict?.name}, {selectedState}
            </strong>{' '}
            soil health &amp; APMC mandi benchmarks
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 7 Columns: Simple Field Form */}
        <div className="lg:col-span-7 min-w-0 km-card space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#122017]/10">
            <h2 className="text-base font-bold text-canopy">1. Enter Your Farm &amp; Crop Details</h2>
            <span className="text-xs text-paddy-700 bg-paddy-50 border border-paddy-100 px-2.5 py-1 rounded-lg font-medium">
              Soil NPK auto-filled for {selectedDistrict?.name}
            </span>
          </div>

          <form onSubmit={handlePredict} className="space-y-5">
            {/* Primary Farmer Inputs: Crop, Land Size, District */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-canopy-muted mb-1">
                  Crop
                </label>
                <select
                  name="crop_name"
                  value={formData.crop_name}
                  onChange={handleInputChange}
                  className="input-field font-semibold"
                >
                  {CROPS.map((c) => (
                    <option key={c.name} value={c.name}>
                      {c.name} ({c.season})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-canopy-muted mb-1">
                  Farm Area
                </label>
                <div className="flex gap-1.5">
                  <input
                    type="number"
                    min="0.1"
                    step="0.1"
                    value={landSize}
                    onChange={(e) => setLandSize(e.target.value)}
                    className="input-field !w-24 font-mono num-tabular font-semibold"
                  />
                  <select
                    aria-label="Land area unit"
                    value={landUnit}
                    onChange={(e) => setLandUnit(e.target.value)}
                    className="input-field flex-1"
                  >
                    <option value="acres">Acres</option>
                    <option value="hectares">Hectares</option>
                    <option value="bigha">Bigha</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-canopy-muted mb-1">
                  District (All India)
                </label>
                <select
                  name="district_id"
                  value={selectedDistrict?.id || ''}
                  onChange={handleInputChange}
                  className="input-field"
                >
                  {allDistricts.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name} ({d.state_code || d.state})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Water & Climate Inputs */}
            <div className="p-4 rounded-xl bg-khadi border border-[#122017]/10 space-y-3">
              <div className="text-xs font-semibold text-canopy">
                2. Water, Rainfall &amp; Field Conditions (Editable)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-canopy-muted mb-1">
                    Seasonal Water / Rain (mm)
                  </label>
                  <input
                    type="number"
                    step="10"
                    min="0"
                    name="historical_rainfall"
                    value={formData.historical_rainfall}
                    onChange={handleInputChange}
                    className="input-field font-mono num-tabular"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-canopy-muted mb-1">
                    Soil Moisture (%)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    min="0"
                    max="100"
                    name="soil_moisture"
                    value={formData.soil_moisture}
                    onChange={handleInputChange}
                    className="input-field font-mono num-tabular"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-canopy-muted mb-1">
                    Temperature (°C)
                  </label>
                  <input
                    type="number"
                    step="0.5"
                    name="historical_temperature"
                    value={formData.historical_temperature}
                    onChange={handleInputChange}
                    className="input-field font-mono num-tabular"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-canopy-muted mb-1">
                    Disease Pressure
                  </label>
                  <select
                    name="potential_diseases"
                    value={formData.potential_diseases}
                    onChange={handleInputChange}
                    className="input-field"
                  >
                    {DISEASES.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Soil Health Card NPK + pH */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-canopy-muted mb-1">
                  Nitrogen (N) kg/ha
                </label>
                <input
                  type="number"
                  step="0.1"
                  name="soil_nitrogen"
                  value={formData.soil_nitrogen}
                  onChange={handleInputChange}
                  className="input-field font-mono num-tabular"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-canopy-muted mb-1">
                  Phosphorus (P) kg/ha
                </label>
                <input
                  type="number"
                  step="0.1"
                  name="soil_phosphorus"
                  value={formData.soil_phosphorus}
                  onChange={handleInputChange}
                  className="input-field font-mono num-tabular"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-canopy-muted mb-1">
                  Potassium (K) kg/ha
                </label>
                <input
                  type="number"
                  step="0.1"
                  name="soil_potassium"
                  value={formData.soil_potassium}
                  onChange={handleInputChange}
                  className="input-field font-mono num-tabular"
                />
              </div>
              <div>
                <label className="block text-[11px] font-medium text-canopy-muted mb-1">
                  Soil pH (3.5–10)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="3.5"
                  max="10"
                  name="soil_ph"
                  value={formData.soil_ph}
                  onChange={handleInputChange}
                  className="input-field font-mono num-tabular"
                />
              </div>
            </div>

            {rainfallHint && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-ochre-50 text-ochre-700 text-xs border border-ochre-600/25">
                <CloudRain className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{rainfallHint}</span>
              </div>
            )}

            <button type="submit" disabled={loading} className="btn-primary w-full !min-h-[48px]">
              {loading ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" />
                  <span>Calculating harvest &amp; mandi income...</span>
                </>
              ) : (
                <>
                  <Sprout className="h-4 w-4" />
                  <span>Calculate Harvest &amp; Mandi Income</span>
                </>
              )}
            </button>
          </form>

          {error && (
            <div className="p-3.5 bg-ochre-50 text-ochre-700 border border-ochre-600/30 rounded-xl text-xs flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        {/* Right 5 Columns: Result Card */}
        <div className="lg:col-span-5 min-w-0 km-card space-y-5">
          {!result ? (
            <div className="py-12 px-4 text-center space-y-3">
              <div className="mx-auto h-12 w-12 rounded-2xl bg-paddy-50 border border-paddy-100 flex items-center justify-center">
                <Sprout className="h-6 w-6 text-paddy-600" />
              </div>
              <h3 className="text-base font-bold text-canopy">
                Ready to Estimate Your {formData.crop_name} Harvest
              </h3>
              <p className="text-xs text-canopy-muted max-w-sm mx-auto leading-relaxed">
                Click <strong>Calculate Harvest &amp; Mandi Income</strong> to get estimated quintals for your{' '}
                <strong>
                  {landSize} {landUnit}
                </strong>{' '}
                farm ({farmHectares.toFixed(2)} ha) along with expected APMC mandi value.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Highlighted Total Farm Income & Harvest Box */}
              <div className="rounded-2xl bg-canopy text-khadi p-5 space-y-3">
                <div className="text-xs text-[#34D399] font-medium">
                  Estimated Total for {landSize} {landUnit} ({farmHectares.toFixed(2)} ha)
                </div>
                <div className="flex items-baseline justify-between gap-2 border-b border-white/10 pb-3">
                  <div>
                    <div className="text-[11px] text-khadi/70">Expected Mandi Value</div>
                    <div className="font-mono num-tabular text-3xl font-bold text-white flex items-center">
                      <IndianRupee className="h-6 w-6 mr-0.5 text-[#34D399]" />
                      <span>{totalFarmIncome}</span>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[11px] text-khadi/70">Total Harvest</div>
                    <div className="font-mono num-tabular text-xl font-semibold text-white">
                      {totalFarmQuintals} qtl
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs text-khadi/75 font-mono num-tabular">
                  <span>Per hectare: {result.yieldKgPerHa} kg/ha</span>
                  <span>Rate: ₹{result.financials.pricePerQuintal}/qtl</span>
                </div>
              </div>

              {/* Water Stress Gauge */}
              <div
                className={`p-3.5 rounded-xl border ${
                  stressHigh
                    ? 'bg-ochre-50 border-ochre-600/30 text-ochre-700'
                    : 'bg-paddy-50/70 border-paddy-600/20 text-paddy-700'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="flex items-center gap-1.5">
                    <Droplets className="h-4 w-4" />
                    <span>{stress.stress_label || 'Moisture Balance'}</span>
                  </span>
                  <span className="font-mono num-tabular">
                    {stress.water_stress_score ?? 0}/100 stress
                  </span>
                </div>
                <div className="h-2 bg-white rounded-full mt-2 overflow-hidden">
                  <div
                    className={`h-full ${stressHigh ? 'bg-ochre-600' : 'bg-paddy-600'}`}
                    style={{ width: `${Math.min(stress.water_stress_score || 12, 100)}%` }}
                  />
                </div>
                <div className="text-[11px] mt-1.5 opacity-90">
                  Water input {stress.rainfall_mm ?? formData.historical_rainfall} mm vs crop demand{' '}
                  {stress.crop_water_need_mm ?? '—'} mm
                </div>
              </div>

              {/* Comparison Chart */}
              <div className="h-44 w-full pt-1">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={result.chartData}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2DEC9" />
                    <XAxis
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fontSize: 11, fill: '#4F5E53' }}
                    />
                    <YAxis hide />
                    <Tooltip
                      formatter={(v) => [`${Math.round(v)} kg/ha`, 'Yield']}
                      cursor={{ fill: 'rgba(18, 32, 23, 0.04)' }}
                    />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]}>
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

      {/* Agronomic Explanation Cards */}
      {result && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="km-card space-y-2.5">
            <h3 className="text-sm font-bold text-canopy flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-ochre-600" />
              <span>Field Limiting Factors</span>
            </h3>
            <ul className="space-y-2 text-xs text-canopy-muted leading-relaxed">
              {(result.limiting_factors || stress.limiting_factors || []).map((item) => (
                <li key={item} className="flex gap-2">
                  <TrendingDown className="h-3.5 w-3.5 text-ochre-600 shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="km-card space-y-2.5">
            <h3 className="text-sm font-bold text-canopy flex items-center gap-2">
              <Leaf className="h-4 w-4 text-paddy-600" />
              <span>Irrigation &amp; Nutrient Advice</span>
            </h3>
            <p className="text-xs text-canopy-muted leading-relaxed">
              {result.recommendations?.irrigation_advice}
            </p>
            <p className="text-xs text-canopy-muted leading-relaxed">
              {result.recommendations?.best_practices}
            </p>
          </div>

          <div className="km-card space-y-2.5">
            <h3 className="text-sm font-bold text-canopy flex items-center gap-2">
              <Info className="h-4 w-4 text-paddy-600" />
              <span>Agronomic Breakdown</span>
            </h3>
            <ul className="text-xs text-canopy-muted space-y-1.5 font-mono num-tabular">
              <li className="flex items-center gap-2">
                <Thermometer className="h-3.5 w-3.5 text-paddy-600 shrink-0" />
                <span>Unstressed potential: {stress.unstressed_yield_kg_ha || '—'} kg/ha</span>
              </li>
              <li className="flex items-center gap-2">
                <Sprout className="h-3.5 w-3.5 text-paddy-600 shrink-0" />
                <span>Regional typical: {stress.typical_yield_kg_ha || '—'} kg/ha</span>
              </li>
              <li className="flex items-center gap-2">
                <CloudRain className="h-3.5 w-3.5 text-paddy-600 shrink-0" />
                <span>Range: {result.recommendations?.expected_yield_range || '—'}</span>
              </li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
};

export default YieldPrediction;
