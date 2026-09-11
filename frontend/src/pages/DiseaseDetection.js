import React, { useState, useEffect } from 'react';
import { useMutation } from 'react-query';
import { Bug, AlertTriangle, CheckCircle, ArrowRight, Loader, Upload, Camera } from 'lucide-react';
import { startDiseaseDetection, submitDiseaseAnswer, scanCropDisease } from '../services/api';

const DiseaseDetection = () => {
  const [activeTab, setActiveTab] = useState('scan'); // 'scan' or 'qa'
  const [sessionId, setSessionId] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [answers, setAnswers] = useState({});
  const [progress, setProgress] = useState(0);
  const [isCompleted, setIsCompleted] = useState(false);
  const [diagnosis, setDiagnosis] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);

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
      setDiagnosis(data.diagnosis);
      setIsCompleted(true);
    },
    onError: (error) => {
      console.error('Scan error:', error);
      alert('Failed to analyze image. Please try again.');
    }
  });

  useEffect(() => {
    startSessionMutation.mutate();
  }, []);

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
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
    if (!questionId || !answer || answer.trim() === '') return;

    setAnswers(prev => ({
      ...prev,
      [questionId]: { question: currentQuestion.text, answer: answer }
    }));
    
    submitAnswerMutation.mutate({
      session_id: sessionId,
      question_id: parseInt(questionId),
      answer: answer.trim()
    });
  };

  const resetDetection = () => {
    setIsCompleted(false);
    setDiagnosis(null);
    setSelectedFile(null);
    setImagePreview(null);
    startSessionMutation.mutate();
  };

  const getSeverityColor = (severity) => {
    switch (severity?.toLowerCase()) {
      case 'critical': return 'text-red-600 bg-red-50';
      case 'high': return 'text-orange-600 bg-orange-50';
      case 'medium': return 'text-yellow-600 bg-yellow-50';
      case 'low': return 'text-green-600 bg-green-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Disease Detection Hub</h1>
        <p className="text-gray-600 mt-2">Identify crop health issues via instant AI image scan or interactive Q&A wizard</p>
      </div>

      {/* Mode Selection Tabs */}
      <div className="flex space-x-4 border-b border-gray-200 pb-3">
        <button
          onClick={() => setActiveTab('scan')}
          className={`px-4 py-2 font-medium rounded-lg transition-colors ${activeTab === 'scan' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
        >
          AI Image Scanner (Offline Vision)
        </button>
        <button
          onClick={() => setActiveTab('qa')}
          className={`px-4 py-2 font-medium rounded-lg transition-colors ${activeTab === 'qa' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
        >
          Interactive Q&A Wizard
        </button>
      </div>

      {activeTab === 'scan' ? (
        <div className="card space-y-6">
          <h2 className="text-xl font-semibold text-gray-900">Upload Crop Leaf Photo</h2>
          
          {!isCompleted ? (
            <div className="space-y-4">
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-primary-500 transition-colors">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="leaf-upload"
                />
                <label htmlFor="leaf-upload" className="cursor-pointer flex flex-col items-center space-y-2">
                  <Upload className="h-12 w-12 text-gray-400" />
                  <span className="text-gray-700 font-medium">Click to upload or drag & drop leaf image</span>
                  <span className="text-xs text-gray-500">Supports PNG, JPG, JPEG</span>
                </label>
              </div>

              {imagePreview && (
                <div className="flex flex-col items-center space-y-4">
                  <img src={imagePreview} alt="Leaf preview" className="h-48 w-48 object-cover rounded-lg shadow-md" />
                  <button
                    onClick={handleScanSubmit}
                    disabled={scanMutation.isLoading}
                    className="btn-primary w-full flex items-center justify-center space-x-2"
                  >
                    {scanMutation.isLoading ? <Loader className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
                    <span>{scanMutation.isLoading ? 'Analyzing Leaf...' : 'Run Offline AI Scan'}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {diagnosis && (
                <div className="p-4 bg-red-50 rounded-lg space-y-3">
                  <h4 className="text-xl font-bold text-red-900">{diagnosis.disease_name}</h4>
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-1 text-xs font-medium rounded ${getSeverityColor(diagnosis.severity)}`}>
                      {diagnosis.severity} Severity
                    </span>
                    <span className="text-sm text-gray-600">
                      
                    </span>
                  </div>
                  <p className="text-gray-700 bg-white p-3 rounded-md">
                    <strong>Treatment:</strong> {diagnosis.treatment}
                  </p>
                  <p className="text-gray-700 bg-white p-3 rounded-md">
                    <strong>Prevention:</strong> {diagnosis.prevention}
                  </p>
                </div>
              )}
              <button onClick={resetDetection} className="btn-primary w-full">Scan Another Leaf</button>
            </div>
          )}
        </div>
      ) : (
        /* Q&A Wizard View */
        <div className="space-y-6">
          {!isCompleted ? (
            <>
              <div className="card">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Progress</span>
                  <span className="text-sm text-gray-500">{Math.round(progress)}%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div className="bg-primary-600 h-2 rounded-full transition-all duration-300" style={{ width: `${progress}%` }}></div>
                </div>
              </div>

              {currentQuestion && (
                <div className="card">
                  <div className="flex items-start space-x-3 mb-6">
                    <Bug className="h-6 w-6 text-primary-600 mt-1" />
                    <div className="flex-1">
                      <h2 className="text-xl font-semibold text-gray-900 mb-2">Question {currentQuestion.id}</h2>
                      <p className="text-gray-700 text-lg">{currentQuestion.text}</p>
                    </div>
                  </div>
                  <div className="space-y-3">
                    {currentQuestion.options.map((option, index) => (
                      <button
                        key={index}
                        onClick={() => handleAnswerSubmit(option)}
                        disabled={submitAnswerMutation.isLoading}
                        className="w-full text-left p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                      >
                        {option}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="card space-y-6">
              {diagnosis ? (
                <div className="p-4 bg-red-50 rounded-lg space-y-3">
                  <h4 className="text-xl font-bold text-red-900">{diagnosis.disease?.name}</h4>
                  <div className="flex items-center space-x-2">
                    <span className={`px-2 py-1 text-xs font-medium rounded ${getSeverityColor(diagnosis.disease?.severity)}`}>
                      {diagnosis.disease?.severity} Severity
                    </span>
                  </div>
                  <p className="text-gray-700 bg-white p-3 rounded-md">
                    <strong>Treatment:</strong> {diagnosis.treatment?.recommendations}
                  </p>
                  <p className="text-gray-700 bg-white p-3 rounded-md">
                    <strong>Prevention:</strong> {diagnosis.treatment?.prevention}
                  </p>
                </div>
              ) : (
                <p>No clear diagnosis found.</p>
              )}
              <button onClick={resetDetection} className="btn-primary w-full">Start New Wizard Session</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default DiseaseDetection;