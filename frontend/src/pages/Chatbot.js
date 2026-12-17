import React, { useEffect, useRef, useState } from 'react';
import { useMutation } from 'react-query';
import { Bot, Globe, Mic, MicOff, Send, User, Volume2 } from 'lucide-react';
import { createChatSession, sendChatMessage } from '../services/api';
import { INDIAN_LANGUAGES, useFarm } from '../context/FarmContext';

const CROPS = ['Rice', 'Wheat', 'Maize', 'Pigeon Pea', 'Black Gram', 'Mustard', 'Sugarcane', 'Tomato', 'Brinjal'];

const Chatbot = () => {
  const {
    allDistricts,
    selectedDistrict,
    selectedState,
    selectDistrictById,
    language,
    languageMeta,
    setLanguage,
  } = useFarm();

  const [messages, setMessages] = useState([]);
  const [inputMessage, setInputMessage] = useState('');
  const [selectedCrop, setSelectedCrop] = useState('Rice');
  const [sessionId, setSessionId] = useState(null);
  const [isTyping, setIsTyping] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [userId] = useState('farmer_' + Date.now());
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const recognitionRef = useRef(null);

  const createSessionMutation = useMutation(
    ({ uid, lang }) => createChatSession(uid, lang),
    {
      onSuccess: (data) => setSessionId(data.session_id),
    }
  );

  const sendMessageMutation = useMutation(sendChatMessage, {
    onSuccess: (data) => {
      const response = data?.response;
      if (!response?.text) throw new Error('Invalid response');
      if (data.session_id && !sessionId) setSessionId(data.session_id);
      const langObj =
        INDIAN_LANGUAGES.find((l) => l.code === response.language) || languageMeta;
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          text: response.text.trim(),
          sender: 'bot',
          language: `${langObj.name} (${langObj.native})`,
          bcp47: langObj.bcp47,
          followUpQuestions: Array.isArray(response.follow_up_questions)
            ? response.follow_up_questions
            : [],
          timestamp: new Date(),
        },
      ]);
      setIsTyping(false);
    },
    onError: () => {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now() + 1,
          text: 'Could not reach the advisory service right now. Please try again in a moment.',
          sender: 'bot',
          language: 'English',
          bcp47: 'en-IN',
          followUpQuestions: [],
          timestamp: new Date(),
          isError: true,
        },
      ]);
      setIsTyping(false);
    },
  });

  useEffect(() => {
    createSessionMutation.mutate({ uid: userId, lang: language });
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
    if (!SpeechRecognition) return;
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }
    const rec = new SpeechRecognition();
    rec.lang = languageMeta.bcp47;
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

    setMessages((prev) => [
      ...prev,
      {
        id: Date.now(),
        text: clean,
        sender: 'user',
        language: `${languageMeta.name} (${languageMeta.native})`,
        timestamp: new Date(),
      },
    ]);
    setInputMessage('');
    setIsTyping(true);

    sendMessageMutation.mutate({
      session_id: sessionId || createSessionMutation.data?.session_id,
      message: clean,
      language,
      district: selectedDistrict?.name || 'Deoria',
      state: selectedState,
      crop: selectedCrop,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-canopy">
            Kisan Sahayak (12 Indian Languages)
          </h1>
          <p className="text-sm text-canopy-muted mt-1">
            Speak or type in your language &middot; Grounded in{' '}
            <strong className="text-canopy">
              {selectedDistrict?.name}, {selectedState}
            </strong>{' '}
            live weather &amp; soil
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            aria-label="Select Indian language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="input-field !w-auto font-medium"
          >
            {INDIAN_LANGUAGES.map((l) => (
              <option key={l.code} value={l.code}>
                {l.native} ({l.name})
              </option>
            ))}
          </select>

          <select
            aria-label="Select farm district"
            value={selectedDistrict?.id || ''}
            onChange={(e) => selectDistrictById(e.target.value)}
            className="input-field !w-auto"
          >
            {allDistricts.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.state_code || d.state})
              </option>
            ))}
          </select>

          <select
            aria-label="Select crop"
            value={selectedCrop}
            onChange={(e) => setSelectedCrop(e.target.value)}
            className="input-field !w-auto"
          >
            {CROPS.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 min-w-0">
          <div className="km-card h-[580px] flex flex-col">
            <div className="flex items-center justify-between pb-4 border-b border-[#122017]/10">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-xl bg-paddy-600 flex items-center justify-center">
                  <Bot className="h-5 w-5 text-white" />
                </div>
                <div>
                  <div className="text-sm font-bold text-canopy">
                    KrishiMitra Voice &amp; Text Advisor
                  </div>
                  <div className="text-xs text-canopy-muted">
                    {selectedDistrict?.name}, {selectedState} &middot; {selectedCrop} &middot;{' '}
                    {languageMeta.native}
                  </div>
                </div>
              </div>
              <span className="text-xs font-medium px-2.5 py-1 rounded-lg bg-paddy-50 text-paddy-700 border border-paddy-100">
                {languageMeta.native}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto py-4 space-y-4">
              {messages.length === 0 && (
                <div className="text-center py-12 px-4 space-y-2">
                  <div className="mx-auto h-12 w-12 rounded-2xl bg-khadi border border-[#122017]/10 flex items-center justify-center">
                    <Bot className="h-6 w-6 text-paddy-600" />
                  </div>
                  <h2 className="text-base font-bold text-canopy">
                    Ask in {languageMeta.native} ({languageMeta.name}) or tap the mic
                  </h2>
                  <p className="text-xs text-canopy-muted max-w-md mx-auto">
                    Ask about today&apos;s spray window, leaf spots, NPK fertilizer dosage, APMC mandi rates, or PM-KISAN / PMFBY crop insurance.
                  </p>
                </div>
              )}

              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex ${
                    message.sender === 'user' ? 'justify-end' : 'justify-start'
                  }`}
                >
                  <div
                    className={`flex items-start gap-2.5 max-w-[85%] ${
                      message.sender === 'user' ? 'flex-row-reverse' : ''
                    }`}
                  >
                    <div
                      className={`h-8 w-8 rounded-xl flex items-center justify-center shrink-0 ${
                        message.sender === 'user' ? 'bg-canopy' : 'bg-paddy-600'
                      }`}
                    >
                      {message.sender === 'user' ? (
                        <User className="h-4 w-4 text-white" />
                      ) : (
                        <Bot className="h-4 w-4 text-white" />
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <div
                        className={`px-4 py-3 rounded-2xl whitespace-pre-line text-sm leading-relaxed ${
                          message.sender === 'user'
                            ? 'bg-canopy text-white'
                            : 'bg-khadi border border-[#122017]/10 text-canopy'
                        }`}
                      >
                        {message.text}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-canopy-muted">
                        <span>{message.language}</span>
                        {message.sender === 'bot' && !message.isError && (
                          <button
                            type="button"
                            onClick={() => speakText(message.text, message.bcp47)}
                            className="inline-flex items-center gap-1 text-paddy-600 hover:text-paddy-700 font-semibold"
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
                              className="text-xs px-3 py-1.5 rounded-xl bg-white border border-[#122017]/12 text-canopy hover:bg-khadi-warm text-left"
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
                <div className="text-xs text-canopy-muted px-2">
                  Preparing {languageMeta.native} advisory...
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="pt-3 border-t border-[#122017]/10 flex items-center gap-2">
              <button
                type="button"
                onClick={toggleVoiceInput}
                className={`min-h-[44px] min-w-[44px] rounded-xl border flex items-center justify-center transition-colors ${
                  isListening
                    ? 'bg-ochre-50 border-ochre-600 text-ochre-700'
                    : 'bg-khadi border-[#122017]/15 text-canopy hover:bg-khadi-warm'
                }`}
                title={`Speak in ${languageMeta.name}`}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <input
                ref={inputRef}
                type="text"
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    submitQuestion();
                  }
                }}
                placeholder={`Type or speak in ${languageMeta.native} (${languageMeta.name})...`}
                className="input-field flex-1"
                disabled={sendMessageMutation.isLoading}
              />
              <button
                type="button"
                onClick={() => submitQuestion()}
                disabled={!inputMessage.trim() || sendMessageMutation.isLoading}
                className="btn-primary !px-4"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Right 4 Columns: Sample Farmer Prompts & 12-Language Switcher */}
        <div className="lg:col-span-4 space-y-5">
          <div className="km-card space-y-3">
            <h3 className="text-sm font-bold text-canopy">Tap a Common Question</h3>
            <div className="space-y-2">
              {[
                "What's today's weather and safe spray window?",
                'आज मौसम कैसा है और सिंचाई कब करें?',
                'ଧାନ ପତ୍ରରେ ହଳଦିଆ ଦାଗ ଦେଖାଯାଉଛି, କଣ କରିବି?',
                'నా పంటకు తెగులు నివారణ ఎలా?',
                'PM-KISAN और फसल बीमा (PMFBY) की जानकारी दें',
              ].map((q, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => submitQuestion(q)}
                  className="w-full text-left p-3 rounded-xl bg-khadi border border-[#122017]/10 hover:bg-khadi-warm text-xs font-medium text-canopy transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          <div className="km-card space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-canopy">
              <Globe className="h-4 w-4 text-paddy-600" />
              <span>Switch Indian Language</span>
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {INDIAN_LANGUAGES.map((l) => (
                <button
                  key={l.code}
                  type="button"
                  onClick={() => setLanguage(l.code)}
                  className={`min-h-[38px] px-2 py-1.5 rounded-xl text-xs font-medium transition-colors ${
                    language === l.code
                      ? 'bg-paddy-600 text-white'
                      : 'bg-khadi text-canopy border border-[#122017]/10 hover:bg-khadi-warm'
                  }`}
                >
                  {l.native}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Chatbot;
