import React, { useEffect, useState } from 'react';
import { useMutation } from 'react-query';
import {
  Camera,
  CheckCircle,
  ClipboardList,
  Loader,
  RefreshCw,
  ShieldAlert,
  Upload,
} from 'lucide-react';
import {
  scanCropDisease,
  startDiseaseDetection,
  submitDiseaseAnswer,
} from '../services/api';
import { useFarm } from '../context/FarmContext';

const DiseaseDetection = () => {
  const { selectedDistrict, selectedState } = useFarm();
  const [activeTab, setActiveTab] = useState('scan');
  const [sessionId, setSessionId] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [answers, setAnswers] = useState({});
  const [progress, setProgress] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [diagnosis, setDiagnosis] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [scanError, setScanError] = useState('');

  const startSessionMutation = useMutation(startDiseaseDetection, {
    onSuccess: (data) => {
      setSessionId(data.session_id);
      setCurrentQuestion(data.question);
      setProgress(0);
      setIsCompleted(false);
      setDiagnosis(null);
      setAnswers({});
    },
  });

  const submitAnswerMutation = useMutation(submitDiseaseAnswer, {
    onSuccess: (data) => {
      setProgress(data.progress || 0);
      if (data.completed) {
        setIsCompleted(true);
        setDiagnosis(data.diagnosis || null);
      } else if (data.next_question) {
        setCurrentQuestion(data.next_question);
      }
    },
  });

  const scanMutation = useMutation(scanCropDisease, {
    onSuccess: (data) => {
      setScanError('');
      setDiagnosis(data.diagnosis);
      setIsCompleted(true);
    },
    onError: () => {
      setScanError('Could not process that image. Please choose a clear JPG or PNG leaf photo under 5 MB.');
    },
  });

  useEffect(() => {
    startSessionMutation.mutate();
    // eslint-disable-next-line
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setScanError('');
      setSelectedFile(file);
      setImagePreview(URL.createObjectURL(file));
    }
  };

  const handleScanSubmit = () => {
    if (!selectedFile) return;
    scanMutation.mutate(selectedFile);
  };

  const handleAnswerSubmit = (answer) => {
    if (!currentQuestion || !sessionId) return;
    const questionId = currentQuestion.id;
    setAnswers((prev) => ({
      ...prev,
      [questionId]: { question: currentQuestion.text, answer },
    }));
    submitAnswerMutation.mutate({
      session_id: sessionId,
      question_id: parseInt(questionId, 10),
      answer: answer.trim(),
    });
  };

  const resetDetection = () => {
    setIsCompleted(false);
    setDiagnosis(null);
    setSelectedFile(null);
    setImagePreview(null);
    setScanError('');
    startSessionMutation.mutate();
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-canopy">
            Crop Leaf Disease Check
          </h1>
          <p className="text-sm text-canopy-muted mt-1">
            Local ONNX vision scanner (38 plant pathologies) + offline symptom checklist for{' '}
            <strong className="text-canopy">{selectedDistrict?.name}, {selectedState}</strong>
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="inline-flex p-1 rounded-xl bg-khadi-warm border border-[#122017]/10">
          <button
            type="button"
            onClick={() => {
              setActiveTab('scan');
              setIsCompleted(false);
              setDiagnosis(null);
            }}
            className={`inline-flex items-center gap-2 min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'scan'
                ? 'bg-paddy-600 text-white'
                : 'text-canopy hover:bg-white/60'
            }`}
          >
            <Camera className="h-4 w-4" />
            <span>Photo Scan</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('qa');
              resetDetection();
            }}
            className={`inline-flex items-center gap-2 min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              activeTab === 'qa'
                ? 'bg-paddy-600 text-white'
                : 'text-canopy hover:bg-white/60'
            }`}
          >
            <ClipboardList className="h-4 w-4" />
            <span>Symptom Q&amp;A</span>
          </button>
        </div>
      </div>

      {activeTab === 'scan' ? (
        <div className="km-card space-y-6">
          {!isCompleted ? (
            <div className="space-y-5">
              <label
                htmlFor="leaf-upload"
                className="cursor-pointer block rounded-2xl border-2 border-dashed border-[#122017]/20 bg-khadi hover:border-paddy-600 transition-colors p-8 text-center"
              >
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                  id="leaf-upload"
                />
                <div className="mx-auto h-12 w-12 rounded-2xl bg-paddy-50 border border-paddy-100 flex items-center justify-center mb-3">
                  <Upload className="h-6 w-6 text-paddy-600" />
                </div>
                <div className="text-base font-semibold text-canopy">
                  Tap to take a leaf photo or upload from gallery
                </div>
                <div className="text-xs text-canopy-muted mt-1">
                  Daylight close-up of a single affected leaf &middot; JPG / PNG up to 5 MB
                </div>
              </label>

              {scanError && (
                <div className="p-3.5 rounded-xl bg-ochre-50 border border-ochre-600/30 text-xs text-ochre-700">
                  {scanError}
                </div>
              )}

              {imagePreview && (
                <div className="flex flex-col sm:flex-row items-center gap-5 p-4 rounded-2xl bg-khadi border border-[#122017]/10">
                  <img
                    src={imagePreview}
                    alt="Selected crop leaf"
                    className="h-40 w-40 object-cover rounded-xl border border-[#122017]/10 shrink-0"
                  />
                  <div className="flex-1 space-y-3 w-full">
                    <div className="text-sm font-semibold text-canopy">
                      Ready for ONNX disease classification
                    </div>
                    <p className="text-xs text-canopy-muted">
                      Runs EfficientNet-B0 with a 55% safety confidence gate so blurry images never trigger unsafe chemical spray advice.
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      <button
                        type="button"
                        onClick={handleScanSubmit}
                        disabled={scanMutation.isLoading}
                        className="btn-primary"
                      >
                        {scanMutation.isLoading ? (
                          <Loader className="h-4 w-4 animate-spin" />
                        ) : (
                          <Camera className="h-4 w-4" />
                        )}
                        <span>
                          {scanMutation.isLoading ? 'Scanning leaf...' : 'Analyze Leaf Now'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={resetDetection}
                        className="btn-secondary"
                      >
                        Choose another photo
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            diagnosis && (
              <div className="space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#122017]/10">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-paddy-600">
                      <CheckCircle className="h-4 w-4" />
                      <span>Diagnosis Complete</span>
                      {diagnosis.inference_ms && (
                        <span className="font-mono num-tabular text-canopy-muted">
                          &middot; {diagnosis.inference_ms} ms CPU
                        </span>
                      )}
                    </div>
                    <h2 className="text-2xl font-bold text-canopy">
                      {diagnosis.disease_name}
                    </h2>
                    <div className="text-xs text-canopy-muted">
                      Crop: <strong className="text-canopy">{diagnosis.affected_crop}</strong>{' '}
                      &middot; Confidence:{' '}
                      <strong className="font-mono num-tabular text-canopy">
                        {((diagnosis.confidence || 0) * 100).toFixed(1)}%
                      </strong>
                    </div>
                  </div>

                  <button type="button" onClick={resetDetection} className="btn-secondary">
                    <RefreshCw className="h-4 w-4" />
                    <span>Scan another leaf</span>
                  </button>
                </div>

                {diagnosis.low_confidence_warning && (
                  <div className="p-4 rounded-xl bg-ochre-50 border border-ochre-600/30 flex items-start gap-3">
                    <ShieldAlert className="h-5 w-5 text-ochre-600 shrink-0 mt-0.5" />
                    <div className="text-xs text-ochre-700 leading-relaxed">
                      <strong>Safety Gate Active:</strong> Image confidence is below 55%. Retake a closer photo in clear daylight or use the Symptom Q&amp;A tab before applying any chemical spray.
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-khadi border border-[#122017]/10 space-y-1.5">
                    <div className="text-xs font-semibold text-canopy">
                      Recommended Field Action
                    </div>
                    <p className="text-sm text-canopy-muted leading-relaxed">
                      {diagnosis.treatment}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-khadi border border-[#122017]/10 space-y-1.5">
                    <div className="text-xs font-semibold text-canopy">
                      Prevention &amp; KVK Support
                    </div>
                    <p className="text-sm text-canopy-muted leading-relaxed">
                      {diagnosis.prevention}
                    </p>
                  </div>
                </div>
              </div>
            )
          )}
        </div>
      ) : (
        /* Interactive Offline Q&A Wizard */
        <div className="km-card space-y-6">
          {!isCompleted && currentQuestion ? (
            <div className="space-y-5">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs text-canopy-muted">
                  <span>Offline Symptom Checklist</span>
                  <span className="font-mono num-tabular">{Math.round(progress)}% complete</span>
                </div>
                <div className="h-2 w-full rounded-full bg-khadi-warm overflow-hidden">
                  <div
                    className="h-full bg-paddy-600 transition-all duration-200"
                    style={{ width: `${Math.max(12, progress)}%` }}
                  />
                </div>
              </div>

              <h2 className="text-lg sm:text-xl font-bold text-canopy">
                {currentQuestion.text}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(currentQuestion.options || []).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    disabled={submitAnswerMutation.isLoading}
                    onClick={() => handleAnswerSubmit(opt)}
                    className="text-left min-h-[52px] p-4 rounded-xl bg-khadi border border-[#122017]/12 hover:border-paddy-600 hover:bg-paddy-50/40 text-sm font-medium text-canopy transition-colors"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          ) : isCompleted && diagnosis ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between border-b border-[#122017]/10 pb-4">
                <div>
                  <div className="text-xs font-semibold text-paddy-600">
                    Symptom Checklist Result
                  </div>
                  <h2 className="text-2xl font-bold text-canopy mt-0.5">
                    {diagnosis.disease_name || 'Field Advisory Ready'}
                  </h2>
                </div>
                <button type="button" onClick={resetDetection} className="btn-secondary">
                  Start over
                </button>
              </div>
              <p className="text-sm text-canopy-muted leading-relaxed">
                {diagnosis.treatment ||
                  'Maintain field drainage, remove affected lower leaves, and verify targeted treatment with your local Krishi Vigyan Kendra (KVK).'}
              </p>
              {Object.keys(answers).length > 0 && (
                <div className="p-4 rounded-xl bg-khadi border border-[#122017]/10 space-y-2">
                  <div className="text-xs font-semibold text-canopy">Recorded Symptoms</div>
                  <ul className="text-xs text-canopy-muted space-y-1">
                    {Object.values(answers).map((item, idx) => (
                      <li key={idx}>
                        &bull; {item.question}: <strong className="text-canopy">{item.answer}</strong>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ) : (
            <div className="py-8 text-center text-sm text-canopy-muted">
              Loading symptom checklist...
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DiseaseDetection;
