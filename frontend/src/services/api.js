import axios from 'axios';

const API_BASE_URL = process.env.REACT_APP_API_URL || 'http://127.0.0.1:8001';

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

const safeId = (param) => {
  if (!param) return null;
  if (typeof param === 'object') {
    return param.id || param.district_id || null;
  }
  return param;
};

export const fetchStates = async () => {
  const response = await api.get('/states');
  return response.data;
};

export const fetchDistricts = async (state = null) => {
  const params = state && state !== 'all' ? { state } : {};
  const response = await api.get('/districts', { params });
  return response.data;
};

export const fetchWeatherData = async (districtId) => {
  const id = safeId(districtId) || 1;
  const response = await api.get(`/districts/${id}/weather`);
  return response.data;
};

export const fetchSoilHealth = async (districtId) => {
  const id = safeId(districtId) || 1;
  const response = await api.get(`/districts/${id}/soil`);
  return response.data;
};

export const predictYield = async (predictionData) => {
  const response = await api.post('/predict-yield', predictionData);
  return response.data;
};

export const scanCropDisease = async (imageFile) => {
  const formData = new FormData();
  formData.append('file', imageFile);

  const response = await api.post('/disease-detection/scan', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const startDiseaseDetection = async () => {
  const response = await api.post('/disease-detection/start');
  return response.data;
};

export const submitDiseaseAnswer = async (params) => {
  const payload = {
    session_id: params.session_id,
    question_id: parseInt(params.question_id, 10),
    answer: params.answer,
  };
  const response = await api.post('/disease-detection/answer', payload);
  return response.data;
};

export const getDetectionStatus = async (sessionId) => {
  const response = await api.get(`/disease-detection/status/${sessionId}`);
  return response.data;
};

export const fetchMarketPrices = async (districtId = null, cropId = null, state = null) => {
  const params = {};
  const dId = safeId(districtId);
  const cId = safeId(cropId);
  if (dId) params.district_id = dId;
  if (cId) params.crop_id = cId;
  if (state && state !== 'all') params.state = state;

  const response = await api.get('/market-prices', { params });
  return response.data;
};

export const fetchPestAlerts = async (districtId = null, state = null) => {
  const params = {};
  const dId = safeId(districtId);
  if (dId) params.district_id = dId;
  if (state && state !== 'all') params.state = state;

  const response = await api.get('/pest-alerts', { params });
  return response.data;
};

export const fetchGovernmentSchemes = async (state = null) => {
  const params = state && state !== 'all' ? { state } : {};
  const response = await api.get('/government-schemes', { params });
  return response.data;
};

export const fetchChatbotLanguages = async () => {
  const response = await api.get('/chatbot/languages');
  return response.data;
};

export const createChatSession = async (userId, language = 'en') => {
  const response = await api.post('/chatbot/session', { user_id: userId, language });
  return response.data;
};

export const sendChatMessage = async (params) => {
  const payload = {
    session_id: params.session_id,
    message: params.message,
    language: params.language || undefined,
    district: params.district || 'Khordha',
    state: params.state || undefined,
    crop: params.crop || 'Rice',
  };
  const response = await api.post('/chatbot/message', payload);
  return response.data;
};

export const getChatHistory = async (sessionId) => {
  const response = await api.get(`/chatbot/history/${sessionId}`);
  return response.data;
};

export const healthCheck = async () => {
  const response = await api.get('/health');
  return response.data;
};

export default api;
