import React, { useEffect, useState } from 'react';

export const NationalPreloader = () => {
  const [visible, setVisible] = useState(() => {
    if (typeof window === 'undefined') return false;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    try {
      return window.sessionStorage.getItem('km_portal_loaded') !== '1';
    } catch {
      return true;
    }
  });
  const [lifting, setLifting] = useState(false);
  const [progress, setProgress] = useState(18);

  useEffect(() => {
    if (!visible) return;
    const t1 = window.setTimeout(() => setProgress(64), 120);
    const t2 = window.setTimeout(() => setProgress(100), 310);
    const t3 = window.setTimeout(() => {
      setLifting(true);
      try {
        window.sessionStorage.setItem('km_portal_loaded', '1');
      } catch {}
    }, 450);
    const t4 = window.setTimeout(() => setVisible(false), 760);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[100] flex flex-col justify-between bg-canopy text-khadi px-6 py-8 transition-transform duration-300 ease-out"
      style={{
        transform: lifting ? 'translate3d(0, -102%, 0)' : 'translate3d(0, 0, 0)',
      }}
    >
      {/* Top Tricolour Civic Hairline */}
      <div className="w-full max-w-5xl mx-auto">
        <div className="flex h-[3px] w-24 rounded-full overflow-hidden mb-4">
          <span className="flex-1 bg-[#D97706]" />
          <span className="flex-1 bg-[#F7F5EF]" />
          <span className="flex-1 bg-[#198754]" />
        </div>
        <div className="flex items-center justify-between text-xs text-khadi/70">
          <span>KrishiMitraAI</span>
          <span className="font-mono num-tabular">28 States &middot; 12 Languages</span>
        </div>
      </div>

      {/* Center Emblem */}
      <div className="w-full max-w-md mx-auto space-y-5">
        <div className="flex items-center gap-3.5">
          <div className="h-12 w-12 rounded-2xl bg-paddy-600 flex items-center justify-center shrink-0">
            <svg viewBox="0 0 32 32" className="h-7 w-7" fill="none">
              <path
                d="M8 23c0-7.5 5.5-13 15-14-1 9.5-6.5 15-14 15m0-1l7-7"
                stroke="#F7F5EF"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <div>
            <div className="text-xl font-semibold tracking-tight text-white">
              KrishiMitraAI
            </div>
            <div className="text-sm text-khadi/75">
              National Crop Health &amp; Farmer Advisory Portal
            </div>
          </div>
        </div>

        <div className="h-[3px] w-full bg-white/10 rounded-full overflow-hidden">
          <div
            className="h-full bg-[#20A464] transition-transform duration-200 origin-left"
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>
      </div>

      <div className="w-full max-w-5xl mx-auto flex items-center justify-between text-xs text-khadi/60">
        <span>Local ONNX Vision &middot; Open-Meteo Live Weather</span>
        <span>Kisan Helpline 1800-180-1551</span>
      </div>
    </div>
  );
};

export default NationalPreloader;
