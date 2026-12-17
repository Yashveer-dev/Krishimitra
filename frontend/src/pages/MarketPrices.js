import React, { useState } from 'react';
import { useQuery } from 'react-query';
import {
  ExternalLink,
  IndianRupee,
  Landmark,
  Search,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { fetchGovernmentSchemes, fetchMarketPrices } from '../services/api';
import { useFarm } from '../context/FarmContext';

const MarketPrices = () => {
  const { allStates, selectedState } = useFarm();
  const [activeTab, setActiveTab] = useState('mandi');
  const [stateFilter, setStateFilter] = useState('all');
  const [cropFilter, setCropFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const { data: marketPricesData } = useQuery(['marketPricesAll'], () =>
    fetchMarketPrices()
  );
  const { data: schemesData } = useQuery(['schemesAll', stateFilter], () =>
    fetchGovernmentSchemes(stateFilter === 'all' ? null : stateFilter)
  );

  const allPrices = marketPricesData?.prices || [];
  const uniqueCrops = [...new Set(allPrices.map((p) => p.crop_name))];

  const filteredPrices = allPrices.filter((p) => {
    const matchState =
      stateFilter === 'all' ||
      (p.state && p.state.toLowerCase() === stateFilter.toLowerCase());
    const matchCrop =
      !cropFilter || p.crop_name.toLowerCase() === cropFilter.toLowerCase();
    const matchSearch =
      !searchTerm ||
      p.crop_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.mandi_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (p.district_name || '').toLowerCase().includes(searchTerm.toLowerCase());
    return matchState && matchCrop && matchSearch;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-canopy">
            APMC Mandi Rates &amp; Farmer Schemes
          </h1>
          <p className="text-sm text-canopy-muted mt-1">
            Compare crop modal prices (₹/quintal) and Central / State subsidies across India
          </p>
        </div>

        {/* Section Switcher */}
        <div className="inline-flex p-1 rounded-xl bg-khadi-warm border border-[#122017]/10">
          <button
            type="button"
            onClick={() => setActiveTab('mandi')}
            className={`inline-flex items-center gap-2 min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'mandi'
                ? 'bg-paddy-600 text-white'
                : 'text-canopy hover:bg-white/60'
            }`}
          >
            <IndianRupee className="h-4 w-4" />
            <span>Mandi Rates</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('schemes')}
            className={`inline-flex items-center gap-2 min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'schemes'
                ? 'bg-paddy-600 text-white'
                : 'text-canopy hover:bg-white/60'
            }`}
          >
            <Landmark className="h-4 w-4" />
            <span>Govt Schemes</span>
          </button>
        </div>
      </div>

      {activeTab === 'mandi' ? (
        <>
          {/* Filter Strip */}
          <div className="km-card">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="block text-xs font-semibold text-canopy-muted mb-1">
                  State
                </label>
                <select
                  value={stateFilter}
                  onChange={(e) => setStateFilter(e.target.value)}
                  className="input-field"
                >
                  <option value="all">All Indian States</option>
                  {allStates.map((st) => (
                    <option key={st.code} value={st.name}>
                      {st.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-canopy-muted mb-1">
                  Crop
                </label>
                <select
                  value={cropFilter}
                  onChange={(e) => setCropFilter(e.target.value)}
                  className="input-field"
                >
                  <option value="">All Crops</option>
                  {uniqueCrops.map((crop) => (
                    <option key={crop} value={crop}>
                      {crop}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-canopy-muted mb-1">
                  Search Mandi or Crop
                </label>
                <div className="relative">
                  <Search className="h-4 w-4 text-canopy-muted absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search mandi, district, crop..."
                    className="input-field pl-10"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Mandi Table */}
          <div className="km-card overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#122017]/10 text-xs text-canopy-muted">
                  <th className="py-3 px-2 font-semibold">Crop</th>
                  <th className="py-3 px-2 font-semibold">APMC Mandi</th>
                  <th className="py-3 px-2 font-semibold">District &amp; State</th>
                  <th className="py-3 px-2 text-right font-semibold">Modal Rate (₹/qtl)</th>
                  <th className="py-3 px-2 text-right font-semibold">Trend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#122017]/10">
                {filteredPrices.map((p, idx) => (
                  <tr key={`${p.crop_name}-${idx}`} className="hover:bg-khadi/60">
                    <td className="py-3.5 px-2 font-semibold text-canopy">{p.crop_name}</td>
                    <td className="py-3.5 px-2 text-canopy">{p.mandi_name}</td>
                    <td className="py-3.5 px-2 text-xs text-canopy-muted">
                      {p.district_name}
                      {p.state ? `, ${p.state}` : ''}
                    </td>
                    <td className="py-3.5 px-2 text-right font-mono num-tabular font-semibold text-canopy">
                      ₹{Number(p.price_per_quintal).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-2 text-right">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium ${
                          p.trend === 'Increasing'
                            ? 'bg-paddy-50 text-paddy-700'
                            : p.trend === 'Decreasing'
                            ? 'bg-ochre-50 text-ochre-700'
                            : 'bg-khadi text-canopy-muted'
                        }`}
                      >
                        {p.trend === 'Increasing' && <TrendingUp className="h-3.5 w-3.5" />}
                        {p.trend === 'Decreasing' && <TrendingDown className="h-3.5 w-3.5" />}
                        <span>{p.trend}</span>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {filteredPrices.length === 0 && (
              <div className="py-10 text-center text-sm text-canopy-muted">
                No mandi listings matched your filter. Try selecting &ldquo;All Indian States&rdquo;.
              </div>
            )}
          </div>
        </>
      ) : (
        /* Government Schemes & Subsidies View */
        <div className="space-y-4">
          <div className="km-card flex flex-wrap items-center justify-between gap-3">
            <div className="text-sm text-canopy">
              Showing Central &amp; State welfare schemes (Active farm:{' '}
              <strong>{selectedState}</strong>)
            </div>
            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="input-field !w-auto"
            >
              <option value="all">All Central &amp; State Schemes</option>
              {allStates.map((st) => (
                <option key={st.code} value={st.name}>
                  Central + {st.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(schemesData?.schemes || []).map((s) => (
              <div
                key={s.id}
                className="km-card flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <span className="inline-block text-xs font-semibold px-2.5 py-0.5 rounded-md bg-paddy-50 text-paddy-700 border border-paddy-100">
                    {s.type} {s.state && s.state !== 'All India' ? `· ${s.state}` : '· All India'}
                  </span>
                  <h3 className="text-base font-bold text-canopy">{s.name}</h3>
                  <p className="text-sm text-canopy-muted leading-relaxed">
                    {s.description}
                  </p>
                  <div className="p-3 rounded-xl bg-khadi border border-[#122017]/10 text-xs space-y-1">
                    <div>
                      <strong className="text-canopy">Benefit:</strong>{' '}
                      <span className="text-canopy-muted">{s.benefits}</span>
                    </div>
                    {s.eligibility && (
                      <div>
                        <strong className="text-canopy">Eligibility:</strong>{' '}
                        <span className="text-canopy-muted">{s.eligibility}</span>
                      </div>
                    )}
                  </div>
                </div>

                {s.application_url && (
                  <a
                    href={s.application_url}
                    target="_blank"
                    rel="noreferrer"
                    className="btn-secondary !justify-between"
                  >
                    <span>Open Official Portal ({s.application_url.replace('https://', '')})</span>
                    <ExternalLink className="h-4 w-4 text-paddy-600" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default MarketPrices;
