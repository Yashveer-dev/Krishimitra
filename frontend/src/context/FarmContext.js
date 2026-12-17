import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useQuery } from 'react-query';
import { fetchDistricts } from '../services/api';

export const INDIAN_LANGUAGES = [
  { code: 'en', name: 'English', native: 'English', bcp47: 'en-IN' },
  { code: 'hi', name: 'Hindi', native: 'हिन्दी', bcp47: 'hi-IN' },
  { code: 'or', name: 'Odia', native: 'ଓଡ଼ିଆ', bcp47: 'or-IN' },
  { code: 'te', name: 'Telugu', native: 'తెలుగు', bcp47: 'te-IN' },
  { code: 'ta', name: 'Tamil', native: 'தமிழ்', bcp47: 'ta-IN' },
  { code: 'bn', name: 'Bengali', native: 'বাংলা', bcp47: 'bn-IN' },
  { code: 'mr', name: 'Marathi', native: 'मराठी', bcp47: 'mr-IN' },
  { code: 'gu', name: 'Gujarati', native: 'ગુજરાતી', bcp47: 'gu-IN' },
  { code: 'pa', name: 'Punjabi', native: 'ਪੰਜਾਬੀ', bcp47: 'pa-IN' },
  { code: 'kn', name: 'Kannada', native: 'ಕನ್ನಡ', bcp47: 'kn-IN' },
  { code: 'ml', name: 'Malayalam', native: 'മലയാളം', bcp47: 'ml-IN' },
  { code: 'as', name: 'Assamese', native: 'অসমীয়া', bcp47: 'as-IN' },
];

const UI_STRINGS = {
  en: {
    navHome: 'My Farm',
    navDisease: 'Leaf Scan',
    navChat: 'Kisan Sahayak',
    navYield: 'Yield & Income',
    navMarket: 'Mandi & Schemes',
    navDistricts: 'All-India Map',
    detectGps: 'Locate My Farm',
    locating: 'Locating...',
    heroTitle: 'Daily field weather, leaf diagnosis & mandi rates for your farm',
    actionScan: 'Scan Crop Leaf',
    actionScanSub: 'Upload or snap a leaf photo for instant disease check',
    actionVoice: 'Ask Kisan Sahayak',
    actionVoiceSub: 'Speak or type in 12 Indian languages',
    actionYield: 'Estimate Harvest & Income',
    actionYieldSub: 'Rainfall-aware yield & mandi revenue calculator',
    actionMandi: 'Mandi Rates & Schemes',
    actionMandiSub: 'APMC prices, PM-KISAN & crop insurance',
    weatherHeading: 'Live Farm Weather',
    soilHeading: 'District Soil Profile',
    schemesHeading: 'Government Schemes & Subsidies',
    mandiHeading: 'APMC Mandi Benchmark Rates',
    pestHeading: 'Regional Crop & Pest Advisories',
  },
  hi: {
    navHome: 'मेरा खेत',
    navDisease: 'पत्ती जांच',
    navChat: 'किसान सहायक',
    navYield: 'उपज व आय',
    navMarket: 'मंडी व योजनाएं',
    navDistricts: 'अखिल भारतीय जिले',
    detectGps: 'मेरा स्थान चुनें (GPS)',
    locating: 'खोज रहे हैं...',
    heroTitle: 'आपके खेत का ताज़ा मौसम, फसल रोग जांच और मंडी भाव',
    actionScan: 'पत्ती की फोटो जांचें',
    actionScanSub: 'फसल रोग की तुरंत पहचान के लिए पत्ती की फोटो लें',
    actionVoice: 'किसान सहायक से पूछें',
    actionVoiceSub: '12 भारतीय भाषाओं में बोलकर या लिखकर सलाह लें',
    actionYield: 'उपज और आय अनुमान',
    actionYieldSub: 'बारिश व मिट्टी के आधार पर पैदावार गणना',
    actionMandi: 'मंडी भाव व सरकारी योजनाएं',
    actionMandiSub: 'APMC मंडी दरें, पीएम-किसान व फसल बीमा',
    weatherHeading: 'खेत का ताज़ा मौसम',
    soilHeading: 'मिट्टी स्वास्थ्य प्रोफ़ाइल (NPK)',
    schemesHeading: 'सरकारी कृषि योजनाएं व अनुदान',
    mandiHeading: 'प्रमुख मंडी भाव (₹/क्विंटल)',
    pestHeading: 'क्षेत्रीय कीट एवं रोग चेतावनी',
  },
  or: {
    navHome: 'ମୋ କ୍ଷେତ',
    navDisease: 'ପତ୍ର ପରୀକ୍ଷା',
    navChat: 'କିଷାନ ସହାୟକ',
    navYield: 'ଅମଳ ଓ ଆୟ',
    navMarket: 'ମଣ୍ଡି ଓ ଯୋଜନା',
    navDistricts: 'ସର୍ବଭାରତୀୟ ଜିଲ୍ଲା',
    detectGps: 'ମୋ ସ୍ଥାନ ଚିହ୍ନଟ (GPS)',
    locating: 'ଖୋଜୁଛି...',
    heroTitle: 'ଆପଣଙ୍କ କ୍ଷେତର ପାଣିପାଗ, ଫସଲ ରୋଗ ପରୀକ୍ଷା ଓ ମଣ୍ଡି ଦର',
    actionScan: 'ପତ୍ର ଫଟୋ ସ୍କାନ୍ କରନ୍ତୁ',
    actionScanSub: 'ଫସଲ ରୋଗ ଚିହ୍ନିବା ପାଇଁ ପତ୍ରର ଫଟୋ ଅପଲୋଡ୍ କରନ୍ତୁ',
    actionVoice: 'କିଷାନ ସହାୟକଙ୍କୁ ପଚାରନ୍ତୁ',
    actionVoiceSub: '୧୨ଟି ଭାରତୀୟ ଭାଷାରେ କଥା ହୁଅନ୍ତୁ କିମ୍ବା ଲେଖନ୍ତୁ',
    actionYield: 'ଅମଳ ଓ ଆୟ ହିସାବ',
    actionYieldSub: 'ବର୍ଷା ଓ ମାଟି ଆଧାରରେ ଅମଳ ଆକଳନ',
    actionMandi: 'ମଣ୍ଡି ଦର ଓ ସରକାରୀ ଯୋଜନା',
    actionMandiSub: 'ମଣ୍ଡି ମୂଲ୍ୟ, PM-KISAN ଓ KALIA ସହାୟତା',
    weatherHeading: 'ଆଜିର ପାଣିପାଗ',
    soilHeading: 'ମାଟି ସ୍ୱାସ୍ଥ୍ୟ (NPK)',
    schemesHeading: 'ସରକାରୀ କୃଷି ଯୋଜନା',
    mandiHeading: 'ମଣ୍ଡି ଦର (₹/କ୍ୱିଣ୍ଟାଲ୍)',
    pestHeading: 'କୀଟ ଓ ରୋଗ ସତର୍କତା',
  },
  te: {
    navHome: 'నా పొలం',
    navDisease: 'ఆకు పరీక్ష',
    navChat: 'కిసాన్ సహాయక్',
    navYield: 'దిగుబడి & ఆదాయం',
    navMarket: 'మార్కెట్ & పథకాలు',
    navDistricts: 'అఖిల భారత జిల్లాలు',
    detectGps: 'నా పొలం లొకేషన్ (GPS)',
    locating: 'వెతుకుతోంది...',
    heroTitle: 'మీ పొలం వాతావరణం, పంట తెగుళ్ల పరీక్ష మరియు మార్కెట్ ధరలు',
    actionScan: 'ఆకు ఫోటో స్కాన్ చేయండి',
    actionScanSub: 'పంట తెగుళ్లను వెంటనే గుర్తించేందుకు ఫోటో తీయండి',
    actionVoice: 'కిసాన్ సహాయక్‌ను అడగండి',
    actionVoiceSub: '12 భారతీయ భాషల్లో మాట్లాడండి లేదా టైప్ చేయండి',
    actionYield: 'దిగుబడి & ఆదాయ అంచనా',
    actionYieldSub: 'వర్షపాతం & భూసారం ఆధారంగా అంచనా',
    actionMandi: 'మార్కెట్ ధరలు & పథకాలు',
    actionMandiSub: 'APMC ధరలు, PM-KISAN & రైతు భరోసా',
    weatherHeading: 'ప్రస్తుత వాతావరణం',
    soilHeading: 'భూసార వివరాలు (NPK)',
    schemesHeading: 'ప్రభుత్వ రైతు పథకాలు',
    mandiHeading: 'మార్కెట్ ధరలు (₹/క్వింటాల్)',
    pestHeading: 'తెగుళ్లు & పురుగుల హెచ్చరికలు',
  },
  ta: {
    navHome: 'என் பண்ணை',
    navDisease: 'இலை பரிசோதனை',
    navChat: 'கிசான் சஹாயக்',
    navYield: 'மகசூல் & வருமானம்',
    navMarket: 'சந்தை & திட்டங்கள்',
    navDistricts: 'அகில இந்திய மாவட்டங்கள்',
    detectGps: 'என் இடம் (GPS)',
    locating: 'தேடுகிறது...',
    heroTitle: 'உங்கள் பண்ணை வானிலை, பயிர் நோய் கண்டறிதல் மற்றும் சந்தை விலைகள்',
    actionScan: 'இலை புகைப்பட பரிசோதனை',
    actionScanSub: 'பயிர் நோயை கண்டறிய இலையின் புகைப்படத்தை பதிவேற்றவும்',
    actionVoice: 'கிசான் உதவியாளரிடம் கேளுங்கள்',
    actionVoiceSub: '12 இந்திய மொழிகளில் பேசலாம் அல்லது தட்டச்சு செய்யலாம்',
    actionYield: 'மகசூல் & வருமான கணிப்பு',
    actionYieldSub: 'மழை மற்றும் மண் வளம் சார்ந்த கணிப்பு',
    actionMandi: 'சந்தை விலை & அரசு திட்டங்கள்',
    actionMandiSub: 'மண்டி விலைகள், PM-KISAN & பயிர் காப்பீடு',
    weatherHeading: 'இன்றைய வானிலை',
    soilHeading: 'மண் வள விவரம் (NPK)',
    schemesHeading: 'அரசு வேளாண் திட்டங்கள்',
    mandiHeading: 'சந்தை விலைகள் (₹/குவிண்டால்)',
    pestHeading: 'பூச்சி மற்றும் நோய் எச்சரிக்கை',
  },
};

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const DEFAULT_DISTRICT = {
  id: 31,
  name: 'Deoria',
  code: 'UP-DEO',
  state: 'Uttar Pradesh',
  state_code: 'UP',
  latitude: 26.5024,
  longitude: 83.7791,
  area_hectares: 253500,
};

const FarmContext = createContext(null);

export const FarmProvider = ({ children }) => {
  const { data: districtsPayload } = useQuery('all-india-districts', () => fetchDistricts('all'));
  const allDistricts = useMemo(
    () => districtsPayload?.districts || [DEFAULT_DISTRICT],
    [districtsPayload]
  );
  const allStates = useMemo(() => {
    if (districtsPayload?.states_available?.length) {
      return districtsPayload.states_available;
    }
    const map = new Map();
    allDistricts.forEach((d) => {
      if (d.state && !map.has(d.state)) {
        map.set(d.state, { code: d.state_code || d.state.slice(0, 2).toUpperCase(), name: d.state });
      }
    });
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [districtsPayload, allDistricts]);

  const [selectedDistrictId, setSelectedDistrictId] = useState(() => {
    try {
      const saved = window.localStorage.getItem('km_district_id');
      return saved ? Number(saved) : 31;
    } catch {
      return 31;
    }
  });

  const [language, setLanguageState] = useState(() => {
    try {
      return window.localStorage.getItem('km_lang') || 'en';
    } catch {
      return 'en';
    }
  });

  const [gpsStatus, setGpsStatus] = useState({ loading: false, note: '' });

  const selectedDistrict = useMemo(
    () => allDistricts.find((d) => d.id === Number(selectedDistrictId)) || allDistricts[0] || DEFAULT_DISTRICT,
    [allDistricts, selectedDistrictId]
  );

  const selectDistrictById = useCallback((id) => {
    const num = Number(id);
    setSelectedDistrictId(num);
    try {
      window.localStorage.setItem('km_district_id', String(num));
    } catch {}
  }, []);

  const selectStateByName = useCallback(
    (stateName) => {
      const firstInState = allDistricts.find(
        (d) => d.state.toLowerCase() === String(stateName).toLowerCase()
      );
      if (firstInState) {
        selectDistrictById(firstInState.id);
      }
    },
    [allDistricts, selectDistrictById]
  );

  const setLanguage = useCallback((code) => {
    setLanguageState(code);
    try {
      window.localStorage.setItem('km_lang', code);
    } catch {}
  }, []);

  const snapToCoordinates = useCallback(
    (lat, lon, sourceLabel) => {
      if (!allDistricts.length) return;
      let nearest = allDistricts[0];
      let bestDist = Infinity;
      for (const d of allDistricts) {
        const km = haversineKm(lat, lon, d.latitude, d.longitude);
        if (km < bestDist) {
          bestDist = km;
          nearest = d;
        }
      }
      selectDistrictById(nearest.id);
      setGpsStatus({
        loading: false,
        note: `${nearest.name}, ${nearest.state} (${sourceLabel})`,
      });
    },
    [allDistricts, selectDistrictById]
  );

  const detectMyFarmLocation = useCallback(async () => {
    setGpsStatus({ loading: true, note: '' });

    const fallbackIpLookup = async () => {
      try {
        const res = await fetch('https://get.geojs.io/v1/ip/geo.json');
        const data = await res.json();
        if (data?.latitude && data?.longitude) {
          snapToCoordinates(parseFloat(data.latitude), parseFloat(data.longitude), 'Auto-located');
          return;
        }
      } catch {}
      setGpsStatus({ loading: false, note: 'Select your state & district manually' });
    };

    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          snapToCoordinates(pos.coords.latitude, pos.coords.longitude, 'GPS');
        },
        () => {
          fallbackIpLookup();
        },
        { enableHighAccuracy: true, timeout: 6000, maximumAge: 120000 }
      );
    } else {
      await fallbackIpLookup();
    }
  }, [snapToCoordinates]);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const t = useCallback(
    (key) => {
      const dict = UI_STRINGS[language] || UI_STRINGS.en;
      return dict[key] || UI_STRINGS.en[key] || key;
    },
    [language]
  );

  const languageMeta = useMemo(
    () => INDIAN_LANGUAGES.find((l) => l.code === language) || INDIAN_LANGUAGES[0],
    [language]
  );

  const value = useMemo(
    () => ({
      allDistricts,
      allStates,
      selectedDistrict,
      selectedState: selectedDistrict?.state || 'Uttar Pradesh',
      selectDistrictById,
      selectStateByName,
      language,
      languageMeta,
      setLanguage,
      gpsStatus,
      detectMyFarmLocation,
      t,
    }),
    [
      allDistricts,
      allStates,
      selectedDistrict,
      selectDistrictById,
      selectStateByName,
      language,
      languageMeta,
      setLanguage,
      gpsStatus,
      detectMyFarmLocation,
      t,
    ]
  );

  return <FarmContext.Provider value={value}>{children}</FarmContext.Provider>;
};

export const useFarm = () => {
  const ctx = useContext(FarmContext);
  if (!ctx) {
    throw new Error('useFarm must be used inside FarmProvider');
  }
  return ctx;
};
