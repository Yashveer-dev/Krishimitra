import React, { useState } from 'react';
import { useQuery } from 'react-query';
import {
  Check,
  Cloud,
  Droplets,
  LocateFixed,
  MapPin,
  Thermometer,
  Wind,
} from 'lucide-react';
import { fetchDistricts, fetchSoilHealth, fetchWeatherData } from '../services/api';
import { useFarm } from '../context/FarmContext';

const DistrictTracking = () => {
  const {
    allStates,
    selectedDistrict: activeFarm,
    selectedState: activeState,
    selectDistrictById,
    detectMyFarmLocation,
    gpsStatus,
  } = useFarm();

  const [stateFilter, setStateFilter] = useState(activeState || 'Uttar Pradesh');

  const { data: districtsData } = useQuery(['districts', stateFilter], () =>
    fetchDistricts(stateFilter)
  );
  const districts = districtsData?.districts || [];

  const { data: weatherMap } = useQuery(
    ['weatherMap', stateFilter, districts.length],
    async () => {
      const results = await Promise.all(
        districts.map((d) => fetchWeatherData(d.id).catch(() => ({ weather: null })))
      );
      return results.reduce((acc, r, idx) => {
        acc[districts[idx].id] = r?.weather;
        return acc;
      }, {});
    },
    { enabled: districts.length > 0 }
  );

  const { data: soilMap } = useQuery(
    ['soilMap', stateFilter, districts.length],
    async () => {
      const results = await Promise.all(
        districts.map((d) => fetchSoilHealth(d.id).catch(() => ({ soil_health: null })))
      );
      return results.reduce((acc, r, idx) => {
        acc[districts[idx].id] = r?.soil_health;
        return acc;
      }, {});
    },
    { enabled: districts.length > 0 }
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-canopy">
            All-India States &amp; District Explorer
          </h1>
          <p className="text-sm text-canopy-muted mt-1">
            Select any district across 28 Indian states to set your active farm weather &amp; soil profile
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={detectMyFarmLocation}
            disabled={gpsStatus.loading}
            className="btn-primary"
          >
            <LocateFixed className="h-4 w-4" />
            <span>{gpsStatus.loading ? 'Locating...' : 'Auto-Locate My Farm (GPS)'}</span>
          </button>

          <select
            aria-label="Filter by Indian State"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            className="input-field !w-auto font-medium"
          >
            <option value="all">All Indexed States</option>
            {allStates.map((st) => (
              <option key={st.code} value={st.name}>
                {st.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* State Quick Pills */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {['Uttar Pradesh', 'Odisha', 'Andhra Pradesh', 'Punjab', 'Maharashtra', 'Tamil Nadu', 'Karnataka', 'West Bengal', 'Rajasthan', 'Gujarat'].map(
          (st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStateFilter(st)}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                stateFilter === st
                  ? 'bg-canopy text-white'
                  : 'bg-white border border-[#122017]/12 text-canopy hover:bg-khadi-warm'
              }`}
            >
              {st}
            </button>
          )
        )}
      </div>

      {/* Districts Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {districts.map((district) => {
          const w = weatherMap?.[district.id];
          const s = soilMap?.[district.id] || district.soil;
          const isCurrentFarm = activeFarm?.id === district.id;

          return (
            <div
              key={district.id}
              className={`km-card flex flex-col justify-between gap-4 ${
                isCurrentFarm ? 'ring-2 ring-paddy-600' : ''
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-medium text-canopy-muted">
                      {district.state} &middot; {district.code}
                    </div>
                    <h3 className="text-lg font-bold text-canopy">{district.name}</h3>
                  </div>

                  {isCurrentFarm ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-paddy-50 text-paddy-700 text-xs font-semibold border border-paddy-100">
                      <Check className="h-3.5 w-3.5" />
                      <span>My Farm</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => selectDistrictById(district.id)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-khadi hover:bg-khadi-warm border border-[#122017]/12 text-xs font-semibold text-canopy transition-colors"
                    >
                      <MapPin className="h-3.5 w-3.5 text-paddy-600" />
                      <span>Set Farm</span>
                    </button>
                  )}
                </div>

                {/* Live Weather Box */}
                <div className="p-3 rounded-xl bg-khadi border border-[#122017]/10 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="flex items-center gap-1.5">
                    <Thermometer className="h-3.5 w-3.5 text-paddy-600" />
                    <span className="font-mono num-tabular font-semibold text-canopy">
                      {w?.temperature ?? w?.temperature_max ?? '--'}°C
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Droplets className="h-3.5 w-3.5 text-paddy-600" />
                    <span className="font-mono num-tabular text-canopy">
                      {w?.humidity ?? '--'}% hum
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Wind className="h-3.5 w-3.5 text-paddy-600" />
                    <span className="font-mono num-tabular text-canopy">
                      {w?.wind_speed ?? '--'} km/h
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Cloud className="h-3.5 w-3.5 text-paddy-600" />
                    <span className="truncate text-canopy-muted">
                      {w?.weather_condition || 'Live'}
                    </span>
                  </div>
                </div>

                {/* Soil Strip */}
                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-canopy-muted">{s?.soil_type || 'Regional Loam'}</span>
                  <span className="font-mono num-tabular text-canopy font-medium">
                    N:{s?.nitrogen ?? '--'} P:{s?.phosphorus ?? '--'} K:{s?.potassium ?? '--'} &middot; pH {s?.ph ?? '--'}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default DistrictTracking;
