import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from 'react-query';
import { FarmProvider } from './context/FarmContext';
import NationalPreloader from './components/NationalPreloader';
import Navbar from './components/Navbar';
import Dashboard from './pages/Dashboard';
import DistrictTracking from './pages/DistrictTracking';
import YieldPrediction from './pages/YieldPrediction';
import DiseaseDetection from './pages/DiseaseDetection';
import Chatbot from './pages/Chatbot';
import MarketPrices from './pages/MarketPrices';
import './index.css';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <FarmProvider>
        <NationalPreloader />
        <Router
          basename={process.env.PUBLIC_URL || ''}
          future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
        >
          <div className="min-h-screen flex flex-col bg-khadi text-canopy overflow-x-hidden">
            <Navbar />
            <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-6 sm:py-8">
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/districts" element={<DistrictTracking />} />
                <Route path="/yield-prediction" element={<YieldPrediction />} />
                <Route path="/disease-detection" element={<DiseaseDetection />} />
                <Route path="/chatbot" element={<Chatbot />} />
                <Route path="/market-prices" element={<MarketPrices />} />
                <Route path="*" element={<Dashboard />} />
              </Routes>
            </main>

            <footer className="border-t border-[#122017]/10 bg-khadi-warm/70 mt-12">
              <div className="max-w-7xl mx-auto px-4 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-canopy-muted">
                <div className="space-y-1">
                  <div className="font-semibold text-canopy">
                    KrishiMitraAI &middot; Pan-India Crop Health &amp; Multilingual Farmer Portal
                  </div>
                  <div>
                    28 States &middot; 12 Indian Languages &middot; Local ONNX Vision (~21 ms CPU) &middot; Open-Meteo Live Weather
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <Link to="/disease-detection" className="hover:text-canopy underline">
                    Leaf Scan
                  </Link>
                  <Link to="/chatbot" className="hover:text-canopy underline">
                    12-Language Sahayak
                  </Link>
                  <Link to="/districts" className="hover:text-canopy underline">
                    All-India Districts
                  </Link>
                  <span className="font-mono num-tabular text-canopy">
                    Kisan Helpline: 1800-180-1551
                  </span>
                </div>
              </div>
            </footer>
          </div>
        </Router>
      </FarmProvider>
    </QueryClientProvider>
  );
}

export default App;
