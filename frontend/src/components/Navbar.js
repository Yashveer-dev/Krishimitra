import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  Camera,
  ChevronDown,
  Compass,
  Globe,
  Home,
  IndianRupee,
  LocateFixed,
  MapPin,
  Menu,
  MessageCircle,
  PhoneCall,
  Sprout,
  X,
} from 'lucide-react';
import { INDIAN_LANGUAGES, useFarm } from '../context/FarmContext';

const Navbar = () => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [locationPickerOpen, setLocationPickerOpen] = useState(false);
  const location = useLocation();

  const {
    allDistricts,
    allStates,
    selectedDistrict,
    selectedState,
    selectDistrictById,
    selectStateByName,
    language,
    languageMeta,
    setLanguage,
    gpsStatus,
    detectMyFarmLocation,
    t,
  } = useFarm();

  const navigation = [
    { name: t('navHome'), href: '/', icon: Home },
    { name: t('navDisease'), href: '/disease-detection', icon: Camera },
    { name: t('navChat'), href: '/chatbot', icon: MessageCircle },
    { name: t('navYield'), href: '/yield-prediction', icon: Sprout },
    { name: t('navMarket'), href: '/market-prices', icon: IndianRupee },
    { name: t('navDistricts'), href: '/districts', icon: Compass },
  ];

  const isActive = (href) =>
    href === '/' ? location.pathname === '/' : location.pathname.startsWith(href);

  useEffect(() => {
    setDrawerOpen(false);
    setLocationPickerOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
        setLocationPickerOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const stateDistricts = allDistricts.filter(
    (d) => d.state.toLowerCase() === selectedState.toLowerCase()
  );

  return (
    <>
      {/* Top National Civic Utility Bar */}
      <div className="bg-canopy text-khadi border-b border-white/10 text-xs">
        <div className="max-w-7xl mx-auto px-4 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-2 w-6 rounded-sm overflow-hidden">
              <span className="flex-1 bg-[#D97706]" />
              <span className="flex-1 bg-[#F7F5EF]" />
              <span className="flex-1 bg-[#198754]" />
            </span>
            <span className="font-medium text-khadi/90">
              Pan-India Digital Agriculture Advisory
            </span>
            <span className="hidden md:inline text-khadi/50">&middot;</span>
            <span className="hidden md:inline text-khadi/75">
              28 States &middot; 12 Indian Languages
            </span>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="tel:18001801551"
              className="hidden sm:inline-flex items-center gap-1.5 text-khadi/85 hover:text-white"
            >
              <PhoneCall className="h-3.5 w-3.5 text-[#34D399]" />
              <span className="font-mono num-tabular">Kisan Helpline: 1800-180-1551</span>
            </a>
          </div>
        </div>
      </div>

      {/* Sticky Main Header */}
      <header className="sticky top-0 z-40 bg-[#F7F5EF]/95 backdrop-blur-md border-b border-[#122017]/10">
        <div className="max-w-7xl mx-auto px-4">
          <div className="flex items-center justify-between h-16 gap-3">
            {/* Brand Mark */}
            <Link to="/" className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              <div className="h-9 w-9 sm:h-10 sm:w-10 rounded-xl bg-paddy-600 flex items-center justify-center shadow-sm">
                <svg viewBox="0 0 32 32" className="h-5 w-5 sm:h-6 sm:w-6" fill="none">
                  <path
                    d="M8 23c0-7.5 5.5-13 15-14-1 9.5-6.5 15-14 15m0-1l7-7"
                    stroke="#F7F5EF"
                    strokeWidth="2.3"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
              <div>
                <div className="text-base sm:text-lg font-bold tracking-tight text-canopy leading-tight">
                  KrishiMitra<span className="text-paddy-600">AI</span>
                </div>
                <div className="hidden sm:block text-[11px] text-canopy-muted leading-tight">
                  All-India Kisan Portal
                </div>
              </div>
            </Link>

            {/* Desktop Primary Nav */}
            <nav aria-label="Primary" className="hidden xl:flex items-center gap-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    to={item.href}
                    className={`inline-flex items-center gap-1.5 whitespace-nowrap min-h-[40px] px-3 py-2 rounded-xl text-[13px] font-medium transition-colors ${
                      active
                        ? 'bg-paddy-600 text-white'
                        : 'text-canopy/80 hover:bg-khadi-warm hover:text-canopy'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    <span>{item.name}</span>
                  </Link>
                );
              })}
            </nav>

            {/* Right Controls: Farm Location Pill + Language Select + Hamburger Menu */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Active Farm Location Trigger */}
              <button
                type="button"
                onClick={() => setLocationPickerOpen((v) => !v)}
                className="inline-flex items-center gap-1 sm:gap-1.5 min-h-[40px] sm:min-h-[42px] px-2.5 sm:px-3 py-1.5 rounded-xl bg-white border border-[#122017]/15 text-xs sm:text-sm font-medium text-canopy hover:bg-khadi-warm transition-colors"
                title="Change farm state or district"
              >
                <MapPin className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-paddy-600 shrink-0" />
                <span className="max-w-[92px] sm:max-w-[160px] truncate">
                  {selectedDistrict?.name}, {selectedDistrict?.state_code || selectedState}
                </span>
                <ChevronDown className="h-3.5 w-3.5 text-canopy-muted shrink-0" />
              </button>

              {/* Compact Indian Language Picker */}
              <div className="hidden sm:flex items-center">
                <label className="sr-only" htmlFor="km-global-lang">
                  Select Language
                </label>
                <select
                  id="km-global-lang"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="min-h-[42px] px-2.5 py-1.5 rounded-xl bg-white border border-[#122017]/15 text-xs sm:text-sm font-medium text-canopy focus:outline-none focus:border-paddy-600"
                >
                  {INDIAN_LANGUAGES.map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.native}
                    </option>
                  ))}
                </select>
              </div>

              {/* Hamburger Menu Trigger (Always accessible on tablet/mobile + full quick drawer on desktop) */}
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                aria-label="Open navigation menu"
                aria-expanded={drawerOpen}
                className="inline-flex items-center justify-center min-h-[42px] min-w-[42px] px-2.5 rounded-xl bg-canopy text-khadi hover:bg-canopy-mid transition-colors"
              >
                <Menu className="h-5 w-5" />
              </button>
            </div>
          </div>

          {/* Inline Expandable Farm Location & GPS Bar */}
          {locationPickerOpen && (
            <div className="py-3.5 border-t border-[#122017]/10 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={detectMyFarmLocation}
                  disabled={gpsStatus.loading}
                  className="btn-primary !min-h-[40px] !py-2 !px-3.5 text-xs sm:text-sm"
                >
                  <LocateFixed className="h-4 w-4" />
                  <span>{gpsStatus.loading ? t('locating') : t('detectGps')}</span>
                </button>

                <select
                  aria-label="Select Indian State"
                  value={selectedState}
                  onChange={(e) => selectStateByName(e.target.value)}
                  className="input-field !w-auto !min-h-[40px] !py-1.5 text-xs sm:text-sm"
                >
                  {allStates.map((st) => (
                    <option key={st.code} value={st.name}>
                      {st.name}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Select District"
                  value={selectedDistrict?.id || ''}
                  onChange={(e) => {
                    selectDistrictById(e.target.value);
                    setLocationPickerOpen(false);
                  }}
                  className="input-field !w-auto !min-h-[40px] !py-1.5 text-xs sm:text-sm font-medium"
                >
                  {(stateDistricts.length ? stateDistricts : allDistricts).map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-3 text-xs text-canopy-muted">
                {gpsStatus.note && <span>{gpsStatus.note}</span>}
                <button
                  type="button"
                  onClick={() => setLocationPickerOpen(false)}
                  className="underline hover:text-canopy"
                >
                  Done
                </button>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Slide-Over Hamburger Navigation & Language Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-canopy/50 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />

          <div className="km-drawer-enter relative z-10 w-full max-w-sm bg-[#F7F5EF] h-full shadow-2xl border-l border-[#122017]/10 flex flex-col justify-between overflow-y-auto p-5">
            <div className="space-y-6">
              {/* Drawer Top Header */}
              <div className="flex items-center justify-between pb-4 border-b border-[#122017]/10">
                <div>
                  <div className="text-base font-bold text-canopy">
                    KrishiMitra<span className="text-paddy-600">AI</span>
                  </div>
                  <div className="text-xs text-canopy-muted">
                    {selectedDistrict?.name}, {selectedState} &middot; {languageMeta.native}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close menu"
                  className="min-h-[42px] min-w-[42px] rounded-xl bg-white border border-[#122017]/15 flex items-center justify-center text-canopy hover:bg-khadi-warm"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* Farm GPS + State/District Inside Drawer */}
              <div className="bg-white rounded-2xl border border-[#122017]/10 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-canopy-muted">
                    Farm Location (All India)
                  </span>
                  <button
                    type="button"
                    onClick={detectMyFarmLocation}
                    disabled={gpsStatus.loading}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-paddy-600 hover:text-paddy-700"
                  >
                    <LocateFixed className="h-3.5 w-3.5" />
                    <span>{gpsStatus.loading ? t('locating') : 'Auto-GPS'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <select
                    aria-label="State"
                    value={selectedState}
                    onChange={(e) => selectStateByName(e.target.value)}
                    className="input-field !min-h-[40px] !py-1.5 !px-2.5 text-xs"
                  >
                    {allStates.map((st) => (
                      <option key={st.code} value={st.name}>
                        {st.name}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="District"
                    value={selectedDistrict?.id || ''}
                    onChange={(e) => selectDistrictById(e.target.value)}
                    className="input-field !min-h-[40px] !py-1.5 !px-2.5 text-xs font-medium"
                  >
                    {(stateDistricts.length ? stateDistricts : allDistricts).map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Navigation Links */}
              <nav className="space-y-1.5" aria-label="Drawer navigation">
                {navigation.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      to={item.href}
                      onClick={() => setDrawerOpen(false)}
                      className={`flex items-center gap-3 min-h-[48px] px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                        active
                          ? 'bg-paddy-600 text-white'
                          : 'bg-white text-canopy border border-[#122017]/10 hover:bg-khadi-warm'
                      }`}
                    >
                      <Icon className="h-5 w-5 shrink-0" strokeWidth={1.75} />
                      <span>{item.name}</span>
                    </Link>
                  );
                })}
              </nav>

              {/* 12 Indian Languages Grid */}
              <div className="space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-canopy-muted">
                  <Globe className="h-3.5 w-3.5 text-paddy-600" />
                  <span>Choose Language (12 Indian Languages)</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {INDIAN_LANGUAGES.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => setLanguage(l.code)}
                      className={`min-h-[38px] px-2 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                        language === l.code
                          ? 'bg-canopy text-white'
                          : 'bg-white text-canopy border border-[#122017]/10 hover:bg-khadi-warm'
                      }`}
                    >
                      {l.native}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Helpline Footer */}
            <div className="pt-5 mt-6 border-t border-[#122017]/10 text-xs text-canopy-muted space-y-1">
              <div className="font-medium text-canopy">
                Toll-Free Kisan Call Centre: <span className="font-mono">1800-180-1551</span>
              </div>
              <div>Works offline-first with local ONNX &amp; Open-Meteo</div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;
