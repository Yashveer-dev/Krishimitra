import React from 'react';
import { useQuery } from 'react-query';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  Camera,
  Cloud,
  Droplets,
  ExternalLink,
  IndianRupee,
  LocateFixed,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Sprout,
  Thermometer,
  Wind,
} from 'lucide-react';
import {
  fetchGovernmentSchemes,
  fetchMarketPrices,
  fetchPestAlerts,
  fetchSoilHealth,
  fetchWeatherData,
} from '../services/api';
import { useFarm } from '../context/FarmContext';

const Dashboard = () => {
  const {
    allDistricts,
    allStates,
    selectedDistrict,
    selectedState,
    selectDistrictById,
    selectStateByName,
    gpsStatus,
    detectMyFarmLocation,
    t,
  } = useFarm();

  const districtId = selectedDistrict?.id || 31;

  const { data: weatherPayload } = useQuery(
    ['weather', districtId],
    () => fetchWeatherData(districtId),
    { enabled: Boolean(districtId) }
  );
  const { data: soilPayload } = useQuery(
    ['soil', districtId],
    () => fetchSoilHealth(districtId),
    { enabled: Boolean(districtId) }
  );
  const { data: pestPayload } = useQuery(
    ['pestAlerts', selectedState],
    () => fetchPestAlerts(null, null)
  );
  const { data: marketPayload } = useQuery('marketPricesHome', () =>
    fetchMarketPrices()
  );
  const { data: schemesPayload } = useQuery(
    ['schemes', selectedState],
    () => fetchGovernmentSchemes(selectedState)
  );

  const weather = weatherPayload?.weather || {
    temperature: '--',
    temperature_max: '--',
    temperature_min: '--',
    humidity: '--',
    rainfall: 0,
    wind_speed: '--',
    weather_condition: 'Loading live weather...',
  };
  const soil = soilPayload?.soil_health || selectedDistrict?.soil || {};

  const stateDistricts = allDistricts.filter(
    (d) => d.state.toLowerCase() === selectedState.toLowerCase()
  );

  const spraySafe =
    Number(weather.rainfall || 0) < 1.5 && Number(weather.wind_speed || 0) < 18;

  const sortedAlerts = [...(pestPayload?.alerts || [])].sort((a, b) => {
    const aMatch = a.state?.toLowerCase() === selectedState.toLowerCase() ? 0 : 1;
    const bMatch = b.state?.toLowerCase() === selectedState.toLowerCase() ? 0 : 1;
    return aMatch - bMatch;
  });

  const sortedPrices = [...(marketPayload?.prices || [])].sort((a, b) => {
    const aMatch = a.state?.toLowerCase() === selectedState.toLowerCase() ? 0 : 1;
    const bMatch = b.state?.toLowerCase() === selectedState.toLowerCase() ? 0 : 1;
    return aMatch - bMatch;
  });

  return (
    <div className="space-y-8">
      {/* =====================================================================
       * 1. NATIONAL FARM COMMAND SPLIT HERO (FARMER ACTIONS + LIVE FIELD CARD)
       * ===================================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left 7 Columns: Location Selector + Headline + 4 Big Farmer Action Tiles */}
        <div className="lg:col-span-7 min-w-0 km-card flex flex-col justify-between gap-6">
          <div className="space-y-4">
            {/* Quick Farm Location Strip */}
            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 p-2.5 rounded-xl bg-khadi border border-[#122017]/10">
              <button
                type="button"
                onClick={detectMyFarmLocation}
                disabled={gpsStatus.loading}
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-lg bg-paddy-600 text-white text-xs font-semibold hover:bg-paddy-700 transition-colors"
              >
                <LocateFixed className="h-3.5 w-3.5 shrink-0" />
                <span>{gpsStatus.loading ? t('locating') : t('detectGps')}</span>
              </button>

              <select
                aria-label="Choose State"
                value={selectedState}
                onChange={(e) => selectStateByName(e.target.value)}
                className="w-full sm:w-auto min-w-0 min-h-[38px] px-2.5 py-1 rounded-lg bg-white border border-[#122017]/15 text-xs font-medium text-canopy focus:outline-none focus:border-paddy-600"
              >
                {allStates.map((st) => (
                  <option key={st.code} value={st.name}>
                    {st.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Choose District"
                value={selectedDistrict?.id || ''}
                onChange={(e) => selectDistrictById(e.target.value)}
                className="w-full sm:w-auto min-w-0 min-h-[38px] px-2.5 py-1 rounded-lg bg-white border border-[#122017]/15 text-xs font-semibold text-canopy focus:outline-none focus:border-paddy-600"
              >
                {(stateDistricts.length ? stateDistricts : allDistricts).map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>

              {gpsStatus.note && (
                <span className="col-span-2 text-[11px] text-paddy-700 font-medium px-1">
                  {gpsStatus.note}
                </span>
              )}
            </div>

            <div className="space-y-2 pt-1">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-canopy leading-snug">
                {t('heroTitle')}
              </h1>
              <p className="text-sm text-canopy-muted max-w-2xl">
                Showing localized advisory for{' '}
                <strong className="text-canopy font-semibold">
                  {selectedDistrict?.name}, {selectedState}
                </strong>{' '}
                ({soil.soil_type || 'Regional Soil Profile'}). Choose a tool below in one tap.
              </p>
            </div>
          </div>

          {/* 4 Thumb-Friendly Farmer Action Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <Link
              to="/disease-detection"
              className="group flex flex-col justify-between p-4 rounded-2xl bg-paddy-600 text-white hover:bg-paddy-700 transition-colors min-h-[116px]"
            >
              <div className="flex items-center justify-between">
                <div className="h-9 w-9 rounded-xl bg-white/15 flex items-center justify-center">
                  <Camera className="h-5 w-5 text-white" />
                </div>
                <ArrowRight className="h-4 w-4 text-white/80 group-hover:translate-x-0.5 transition-transform" />
              </div>
              <div className="mt-3">
                <div className="text-base font-semibold leading-snug">
                  {t('actionScan')}
                </div>
                <div className="text-xs text-white/80 mt-0.5">
                  {t('actionScanSub')}
                </div>
              </div>
            </Link>

            <Link
              to="/chatbot"
              className="group flex flex-col justify-between p-4 rounded-2xl bg-canopy text-khadi hover:bg-canopy-mid transition-colors min-h-[116px]"
            >
              <div className="flex items-center justify-between">
                <div className="h-9 w-9 rounded-xl bg-white/10 flex items-center justify-center">
                  <MessageCircle className="h-5 w-5 text-[#34D399]" />
                </div>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-white/10 text-khadi/90">
                  12 Languages + Mic
                </span>
              </div>
              <div className="mt-3">
                <div className="text-base font-semibold text-white leading-snug">
                  {t('actionVoice')}
                </div>
                <div className="text-xs text-khadi/75 mt-0.5">
                  {t('actionVoiceSub')}
                </div>
              </div>
            </Link>

            <Link
              to="/yield-prediction"
              className="group flex flex-col justify-between p-4 rounded-2xl bg-khadi border border-[#122017]/12 hover:bg-khadi-warm transition-colors min-h-[112px]"
            >
              <div className="flex items-center justify-between">
                <div className="h-9 w-9 rounded-xl bg-paddy-50 border border-paddy-100 flex items-center justify-center">
                  <Sprout className="h-5 w-5 text-paddy-600" />
                </div>
                <ArrowRight className="h-4 w-4 text-canopy-muted group-hover:translate-x-0.5 transition-transform" />
              </div>
              <div className="mt-3">
                <div className="text-base font-semibold text-canopy leading-snug">
                  {t('actionYield')}
                </div>
                <div className="text-xs text-canopy-muted mt-0.5">
                  {t('actionYieldSub')}
                </div>
              </div>
            </Link>

            <Link
              to="/market-prices"
              className="group flex flex-col justify-between p-4 rounded-2xl bg-khadi border border-[#122017]/12 hover:bg-khadi-warm transition-colors min-h-[112px]"
            >
              <div className="flex items-center justify-between">
                <div className="h-9 w-9 rounded-xl bg-ochre-50 border border-ochre-100 flex items-center justify-center">
                  <IndianRupee className="h-5 w-5 text-ochre-600" />
                </div>
                <ArrowRight className="h-4 w-4 text-canopy-muted group-hover:translate-x-0.5 transition-transform" />
              </div>
              <div className="mt-3">
                <div className="text-base font-semibold text-canopy leading-snug">
                  {t('actionMandi')}
                </div>
                <div className="text-xs text-canopy-muted mt-0.5">
                  {t('actionMandiSub')}
                </div>
              </div>
            </Link>
          </div>
        </div>

        {/* Right 5 Columns: The Bright Moment — Live Farm Meteorology & Soil Health Ledger */}
        <div className="lg:col-span-5 min-w-0 rounded-2xl bg-canopy text-khadi p-5 sm:p-6 flex flex-col justify-between gap-5 border border-[#122017]">
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-xs text-[#34D399] font-medium">
                  <span className="h-2 w-2 rounded-full bg-[#34D399]" />
                  <span>{t('weatherHeading')} (Open-Meteo)</span>
                </div>
                <h2 className="text-xl font-bold text-white mt-0.5">
                  {selectedDistrict?.name}, {selectedState}
                </h2>
              </div>
              <Cloud className="h-6 w-6 text-khadi/60 shrink-0" />
            </div>

            <div className="flex items-baseline justify-between border-b border-white/10 pb-4">
              <div className="font-mono num-tabular text-4xl sm:text-5xl font-semibold text-white">
                {weather.temperature !== undefined ? `${weather.temperature}°C` : `${weather.temperature_max}°C`}
              </div>
              <div className="text-right text-xs text-khadi/75 space-y-0.5">
                <div>{weather.weather_condition}</div>
                <div className="font-mono num-tabular">
                  H: {weather.temperature_max}° &middot; L: {weather.temperature_min}°
                </div>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="p-2.5 rounded-xl bg-white/[0.06]">
                <div className="flex items-center gap-1 text-khadi/70">
                  <Droplets className="h-3.5 w-3.5 text-[#34D399]" />
                  <span>Humidity</span>
                </div>
                <div className="font-mono num-tabular text-base font-semibold text-white mt-1">
                  {weather.humidity}%
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-white/[0.06]">
                <div className="flex items-center gap-1 text-khadi/70">
                  <Thermometer className="h-3.5 w-3.5 text-[#34D399]" />
                  <span>Rainfall</span>
                </div>
                <div className="font-mono num-tabular text-base font-semibold text-white mt-1">
                  {weather.rainfall} mm
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-white/[0.06]">
                <div className="flex items-center gap-1 text-khadi/70">
                  <Wind className="h-3.5 w-3.5 text-[#34D399]" />
                  <span>Wind</span>
                </div>
                <div className="font-mono num-tabular text-base font-semibold text-white mt-1">
                  {weather.wind_speed} km/h
                </div>
              </div>
            </div>

            {/* Field Spray Suitability Indicator */}
            <div
              className={`px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-center gap-2 ${
                spraySafe
                  ? 'bg-[#198754]/25 text-[#A7F3D0] border border-[#34D399]/25'
                  : 'bg-[#D97706]/25 text-[#FDE68A] border border-[#F59E0B]/30'
              }`}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" />
              <span>
                {spraySafe
                  ? 'Calm wind & low rain: suitable window for foliar nutrient or neem spray'
                  : 'High wind or active rain: postpone foliar spraying to prevent runoff'}
              </span>
            </div>

            {/* 5-Day Upcoming Open-Meteo Outlook */}
            {Array.isArray(weather.forecast_5d) && weather.forecast_5d.length > 0 && (
              <div className="grid grid-cols-5 gap-1.5 pt-1">
                {weather.forecast_5d.map((day) => (
                  <div
                    key={day.date}
                    className="p-2 rounded-xl bg-white/[0.05] text-center space-y-0.5"
                  >
                    <div className="text-[11px] text-khadi/70 font-medium">{day.day}</div>
                    <div className="font-mono num-tabular text-xs font-semibold text-white">
                      {day.max}°/{day.min}°
                    </div>
                    <div className="font-mono num-tabular text-[10px] text-[#34D399]">
                      {day.rain}mm
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Soil Health Card Summary Box */}
          <div className="rounded-xl bg-[#F7F5EF] text-canopy p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-canopy">
                {t('soilHeading')}
              </span>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-paddy-50 text-paddy-700 border border-paddy-100">
                {soil.soil_type || 'Alluvial Loam'}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-2 text-center">
              <div className="p-2 rounded-lg bg-white border border-[#122017]/10">
                <div className="text-[11px] text-canopy-muted">N</div>
                <div className="font-mono num-tabular text-sm font-semibold text-canopy">
                  {soil.nitrogen ?? 46}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-white border border-[#122017]/10">
                <div className="text-[11px] text-canopy-muted">P</div>
                <div className="font-mono num-tabular text-sm font-semibold text-canopy">
                  {soil.phosphorus ?? 20}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-white border border-[#122017]/10">
                <div className="text-[11px] text-canopy-muted">K</div>
                <div className="font-mono num-tabular text-sm font-semibold text-canopy">
                  {soil.potassium ?? 36}
                </div>
              </div>
              <div className="p-2 rounded-lg bg-white border border-[#122017]/10">
                <div className="text-[11px] text-canopy-muted">pH</div>
                <div className="font-mono num-tabular text-sm font-semibold text-canopy">
                  {soil.ph ?? 6.9}
                </div>
              </div>
            </div>

            <Link
              to="/yield-prediction"
              className="inline-flex items-center gap-1 text-xs font-semibold text-paddy-600 hover:text-paddy-700"
            >
              <span>Forecast yield using {selectedDistrict?.name} soil values</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* =====================================================================
       * 2. MANDI RATES TABLE (7 COLS) + REGIONAL PEST ADVISORIES (5 COLS)
       * ===================================================================== */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* APMC Mandi Benchmark Table */}
        <div className="lg:col-span-7 min-w-0 km-card space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-canopy">{t('mandiHeading')}</h2>
              <p className="text-xs text-canopy-muted">
                Modal prices in ₹ per quintal (100 kg) across major Indian APMC markets
              </p>
            </div>
            <Link
              to="/market-prices"
              className="text-xs font-semibold text-paddy-600 hover:text-paddy-700 inline-flex items-center gap-1 shrink-0"
            >
              <span>Filter all mandis</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#122017]/10 text-xs text-canopy-muted">
                  <th className="py-2.5 font-medium">Crop</th>
                  <th className="py-2.5 font-medium">Mandi &amp; State</th>
                  <th className="py-2.5 text-right font-medium">Rate (₹/qtl)</th>
                  <th className="py-2.5 text-right font-medium">Trend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#122017]/10">
                {sortedPrices.slice(0, 6).map((p, idx) => (
                  <tr key={`${p.crop_name}-${p.mandi_name}-${idx}`} className="hover:bg-khadi/60">
                    <td className="py-3 font-semibold text-canopy">{p.crop_name}</td>
                    <td className="py-3 text-xs text-canopy-muted">
                      {p.mandi_name}
                      {p.state ? ` (${p.state})` : ''}
                    </td>
                    <td className="py-3 text-right font-mono num-tabular font-semibold text-canopy">
                      ₹{Number(p.price_per_quintal).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 text-right">
                      <span
                        className={`inline-block px-2 py-0.5 rounded-md text-xs font-medium ${
                          p.trend === 'Increasing'
                            ? 'bg-paddy-50 text-paddy-700'
                            : p.trend === 'Decreasing'
                            ? 'bg-ochre-50 text-ochre-700'
                            : 'bg-khadi text-canopy-muted'
                        }`}
                      >
                        {p.trend}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Regional Pest & Disease Advisories */}
        <div className="lg:col-span-5 min-w-0 km-card space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-canopy">{t('pestHeading')}</h2>
              <p className="text-xs text-canopy-muted">
                Field scouting alerts &amp; low-toxicity IPM measures
              </p>
            </div>
            <Link
              to="/disease-detection"
              className="text-xs font-semibold text-paddy-600 hover:text-paddy-700"
            >
              Scan leaf
            </Link>
          </div>

          <div className="space-y-3">
            {sortedAlerts.slice(0, 3).map((alert) => {
              const high = alert.severity?.toLowerCase() === 'high';
              return (
                <div
                  key={alert.id}
                  className={`p-3.5 rounded-xl border ${
                    high
                      ? 'bg-ochre-50/70 border-ochre-600/25'
                      : 'bg-khadi border-[#122017]/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <AlertTriangle
                        className={`h-4 w-4 shrink-0 ${
                          high ? 'text-ochre-600' : 'text-paddy-600'
                        }`}
                      />
                      <span className="font-semibold text-sm text-canopy">
                        {alert.pest_name}
                      </span>
                    </div>
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-white border border-[#122017]/10 text-canopy">
                      {alert.district_name}
                      {alert.state ? `, ${alert.state}` : ''}
                    </span>
                  </div>
                  <p className="text-xs text-canopy-muted mt-1.5 leading-relaxed">
                    {alert.recommended_action}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* =====================================================================
       * 3. CENTRAL & STATE GOVERNMENT SCHEMES EXPLORER
       * ===================================================================== */}
      <section className="km-card space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-canopy">{t('schemesHeading')}</h2>
            <p className="text-xs text-canopy-muted">
              Verified Central &amp; {selectedState} farmer welfare, insurance, and irrigation portals
            </p>
          </div>
          <Link
            to="/districts"
            className="inline-flex items-center gap-1 text-xs font-semibold text-paddy-600 hover:text-paddy-700"
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>Explore all 28 states</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {(schemesPayload?.schemes || []).slice(0, 4).map((scheme) => (
            <div
              key={scheme.id}
              className="p-4 rounded-xl bg-khadi border border-[#122017]/10 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <span className="inline-block text-[11px] font-semibold px-2 py-0.5 rounded bg-white border border-[#122017]/10 text-paddy-700">
                  {scheme.type} {scheme.state && scheme.state !== 'All India' ? `· ${scheme.state}` : '· All India'}
                </span>
                <h3 className="text-sm font-bold text-canopy leading-snug">
                  {scheme.name}
                </h3>
                <p className="text-xs text-canopy-muted leading-relaxed">
                  {scheme.benefits || scheme.description}
                </p>
              </div>

              {scheme.application_url && (
                <a
                  href={scheme.application_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-paddy-600 hover:text-paddy-700"
                >
                  <span>Official portal</span>
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
