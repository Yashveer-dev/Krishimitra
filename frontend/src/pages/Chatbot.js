import React, { useState, useEffect, useRef } from 'react';
import { useMutation, useQuery } from 'react-query';
import { Send, Bot, User, Globe, Volume2, Mic, MicOff } from 'lucide-react';
import { createChatSession, sendChatMessage, fetchDistricts } from '../services/api';

const INDIAN_LANGUAGES = [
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

const CROPS = ['Rice', 'Wheat', 'Maize', 'Pigeon Pea', 'Black Gram', 'Mustard', 'Sugarcane', 'Tomato', 'Brinjal'];

const Chatbot = () => {
  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [selectedLang, setSelectedLang] = useState('en');
  const [selectedDistrict, setSelectedDistrict] = useState('Khordha');
  const [selectedCrop, setSelectedCrop] = useState('Rice');
  const [sessionId, setSessionId] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [userId] = useState('farmer_' + Date.now());
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);

  const { data: districtsData } = useQuery('all-districts', () => fetchDistricts());
  const districts = districtsData?.districts || [];

  const createSessionMutation = useMutation(
    ({ uid, lang }) => createChatSession(uid, lang),
    {
      onSuccess: (data) => setSessionId(data.session_id),
    }
  );

  const sendMessageMutation = useMutation(sendChatMessage, {
    onSuccess: (data) => {
      const response = data?.response;
      if (!response?.text) {
        throw new Error('Invalid response format');
      }
      if (data.session_id && !sessionId) {
        setSessionId(data.session_id);
      }
      const langObj = INDIAN_LANGUAGES.find((l) => l.code === response.language) || INDIAN_LANGUAGES[0];
      const botMessage = {
        id: Date.now() + 1,
        text: response.text.trim(),
        sender: 'bot',
        languageCode: langObj.code,
        language: `${langObj.name} (${langObj.native})`,
        bcp47: langObj.bcp47,
        category: response.category || 'general',
        confidence: typeof response.confidence === 'number' ? response.confidence : 0.8,
        source: response.source || 'offline_indic_locale',
        followUpQuestions: Array.isArray(response.follow_up_questions) ? response.follow_up_questions : [],
        timestamp: new Date(),
      };
      setMessages((prev) => [...prev, botMessage]);
      setIsTyping(false);
    },
    onError: () => {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          text: 'Unable to reach the advisory server right now. Please check your connection and try again.',
          sender: 'bot',
          language: 'English',
          bcp47: 'en-IN',
          category: 'error',
          confidence: 0,
          followUpQuestions: [],
          timestamp: new Date(),
          isError: true,
        },
      ]);
      setIsTyping(false);
    },
  });

  useEffect(() => {
    createSessionMutation.mutate({ uid: userId, lang: selectedLang });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const speakText = (text, bcp47 = 'en-IN') => {
    if (typeof window === 'undefined' || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.replace(/•/g, ''));
    utter.lang = bcp47;
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  };

  const toggleVoiceInput = () => {
    const SpeechRecognition =
      typeof window !== 'undefined' &&
      (window.SpeechRecognition || window.webkitSpeechRecognition);
    if (!SpeechRecognition) {
      alert('Browser voice recognition is supported in Chrome and Edge.');
      return;
    }
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }
    const langMeta = INDIAN_LANGUAGES.find((l) => l.code === selectedLang) || INDIAN_LANGUAGES[0];
    const rec = new SpeechRecognition();
    rec.lang = langMeta.bcp47;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onstart = () => setIsListening(true);
    rec.onend = () => setIsListening(false);
    rec.onerror = () => setIsListening(false);
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInputMessage((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognitionRef.current = rec;
    rec.start();
  };

  const submitQuestion = (rawText) => {
    const clean = (rawText ?? inputMessage).trim();
    if (!clean || sendMessageMutation.isLoading) return;

    const langObj = INDIAN_LANGUAGES.find((l) => l.code === selectedLang) || INDIAN_LANGUAGES[0];
    const distObj = districts.find((d) => d.name === selectedDistrict);

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        text: clean,
        sender: 'user',
        language: `${langObj.name} (${langObj.native})`,
        timestamp: new Date(),
      },
    ]);
    setInputMessage('');
    setIsTyping(true);

    sendMessageMutation.mutate({
      session_id: sessionId || createSessionMutation.data?.session_id,
      message: clean,
      language: selectedLang,
      district: selectedDistrict,
      state: distObj?.state,
      crop: selectedCrop,
    });
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitQuestion();
    }
  };

  const activeLangMeta = INDIAN_LANGUAGES.find((l) => l.code === selectedLang) || INDIAN_LANGUAGES[0];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Multilingual Kisan Assistant</h1>
          <p className="text-gray-600 mt-1">
            Pan-India crop, weather, disease, mandi &amp; scheme advisory across 12 Indian languages
          </p>
        </div>

        {/* Language, District & Crop Context Controls */}
        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Select Indian language"
            value={selectedLang}
            onChange={(e) => setSelectedLang(e.target.value)}
            className="input-field w-auto text-sm font-medium"
          >
            {INDIAN_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.native} ({l.name})
              </option>
            ))}
          </select>

          <select
            aria-label="Select district"
            value={selectedDistrict}
            onChange={(e) => setSelectedDistrict(e.target.value)}
            className="input-field w-auto text-sm"
          >
            {districts.length > 0 ? (
              districts.map((d) => (
                <option key={d.id} value={d.name}>
                  {d.name} ({d.state_code || d.state})
                </option>
              ))
            ) : (
              <option value="Khordha">Khordha (OD)</option>
            )}
          </select>

          <select
            aria-label="Select crop"
            value={selectedCrop}
            onChange={(e) => setSelectedCrop(e.target.value)}
            className="input-field w-auto text-sm"
          >
            {CROPS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3">
          <div className="card h-[620px] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b">
              <div className="flex items-center space-x-3">
                <div className="h-10 w-10 bg-primary-600 rounded-full flex items-center justify-center">
                  <Bot className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">KrishiMitra Advisory</h2>
                  <p className="text-xs text-gray-500">
                    {selectedDistrict} &middot; {selectedCrop} &middot; Responding in {activeLangMeta.native}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center px-2.5 py-1 text-xs font-medium bg-green-100 text-green-800 rounded">
                <span className="h-2 w-2 bg-green-500 rounded-full mr-1.5" />
                12 Languages Active
              </span>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-4">
              {messages.length === 0 && (
                <div className="text-center py-10 px-4">
                  <Bot className="h-12 w-12 text-gray-400 mx-auto mb-3" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    Ask in {activeLangMeta.native} ({activeLangMeta.name}) or type in any Indian script
                  </h3>
                  <p className="text-sm text-gray-600 max-w-lg mx-auto">
                    Grounded in live district weather, soil NPK profiles, crop disease management, mandi rates, and Central/State farmer schemes.
                  </p>
                </div>
              )}

              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`flex items-start space-x-3 max-w-[82%] ${
                      message.sender === 'user' ? 'flex-row-reverse space-x-reverse' : ''
                    }`}
                  >
                    <div
                      className={`h-8 w-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                        message.sender === 'user' ? 'bg-blue-600' : 'bg-primary-600'
                      }`}
                    >
                      {message.sender === 'user' ? (
                        <User className="h-4 w-4 text-white" />
                      ) : (
                        <Bot className="h-4 w-4 text-white" />
                      )}
                    </div>

                    <div className={`space-y-1.5 ${message.sender === 'user' ? 'text-right' : 'text-left'}`}>
                      <div
                        className={`inline-block px-4 py-2.5 rounded-lg whitespace-pre-line text-sm leading-relaxed ${
                          message.sender === 'user'
                            ? 'bg-blue-600 text-white'
                            : 'bg-gray-100 text-gray-900'
                        }`}
                      >
                        {message.text}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
                        <span>{message.language}</span>
                        <span>•</span>
                        <span>{new Date(message.timestamp).toLocaleTimeString()}</span>
                        {message.sender === 'bot' && !message.isError && (
                          <button
                            type="button"
                            onClick={() => speakText(message.text, message.bcp47)}
                            className="inline-flex items-center gap-1 text-primary-600 hover:text-primary-700 font-medium"
                            title="Listen aloud"
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                            <span>Listen</span>
                          </button>
                        )}
                      </div>

                      {message.followUpQuestions?.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {message.followUpQuestions.map((fq, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => submitQuestion(fq)}
                              className="text-xs px-2.5 py-1 rounded-full bg-green-50 text-green-800 border border-green-200 hover:bg-green-100"
                            >
                              {fq}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ))}

              {isTyping && (
                <div className="flex justify-start">
                  <div className="bg-gray-100 px-4 py-2 rounded-lg text-xs text-gray-500">
                    Preparing {activeLangMeta.native} advisory...
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="pt-4 border-t">
              <div className="flex space-x-2">
                <button
                  type="button"
                  onClick={toggleVoiceInput}
                  className={`p-3 rounded-lg border ${
                    isListening
                      ? 'bg-red-50 border-red-300 text-red-600'
                      : 'bg-gray-50 border-gray-200 text-gray-600 hover:bg-gray-100'
                  }`}
                  title={`Speak in ${activeLangMeta.name}`}
                >
                  {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>
                <input
                  ref={inputRef}
                  type="text"
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={`Ask in ${activeLangMeta.native} (${activeLangMeta.name})...`}
                  className="flex-1 input-field"
                  disabled={sendMessageMutation.isLoading}
                />
                <button
                  type="button"
                  onClick={() => submitQuestion()}
                  disabled={!inputMessage.trim() || sendMessageMutation.isLoading}
                  className="btn-primary p-3"
                >
                  <Send className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          <div className="card">
            <h3 className="text-base font-semibold text-gray-900 mb-3">Quick Prompts</h3>
            <div className="space-y-2">
              {[
                "What's the weather and spray window today?",
                'आज मौसम कैसा है और सिंचाई कब करें?',
                'ଧାନ ପତ୍ରରେ ହଳଦିଆ ଦାଗ দেখাଯାଉଛି, କଣ କରିବି?',
                'PM-KISAN और फसल बीमा (PMFBY) की जानकारी दें',
              ].map((question, index) => (
                <button
                  key={index}
                  type="button"
                  onClick={() => submitQuestion(question)}
                  className="w-full text-left p-2.5 text-xs bg-gray-50 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  {question}
                </button>
              ))}
            </div>
          </div>

          <div className="card bg-blue-50 border-blue-200">
            <h3 className="text-base font-semibold text-blue-900 mb-3 flex items-center space-x-2">
              <Globe className="h-4 w-4" />
              <span>Supported Indian Languages</span>
            </h3>
            <div className="flex flex-wrap gap-1.5">
              {INDIAN_LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setSelectedLang(l.code)}
                  className={`px-2 py-1 rounded text-xs font-medium ${
                    selectedLang === l.code
                      ? 'bg-blue-600 text-white'
                      : 'bg-white text-blue-900 border border-blue-200'
                  }`}
                >
                  {l.native}
                </button>
              ))}
            </div>
            <p className="text-xs text-blue-800 mt-3">
              Auto-detects Devanagari, Odia, Telugu, Tamil, Bengali, Gujarati, Gurmukhi, Kannada &amp; Malayalam scripts + voice mic input.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chatbot;
