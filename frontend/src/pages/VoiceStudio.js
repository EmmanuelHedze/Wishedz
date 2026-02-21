import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Upload, Mic2, ArrowLeft, CheckCircle, Loader } from 'lucide-react';
import api from '../utils/api';
import { toast, Toaster } from 'sonner';

const VoiceStudio = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [voiceName, setVoiceName] = useState('');
  const [audioFile, setAudioFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [voices, setVoices] = useState([]);

  useEffect(() => {
    fetchVoices();
  }, []);

  const fetchVoices = async () => {
    try {
      const response = await api.get('/api/voice/list');
      setVoices(response.data.voices || []);
    } catch (error) {
      console.error('Failed to fetch voices');
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('audio/')) {
        toast.error('Please upload an audio file');
        return;
      }
      setAudioFile(file);
      setStep(2);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!audioFile || !voiceName) return;

    try {
      setLoading(true);
      const formData = new FormData();
      formData.append('audio_file', audioFile);
      formData.append('name', voiceName);

      await api.post('/api/voice/clone', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      toast.success('Voice cloned successfully!');
      setStep(3);
      fetchVoices();
    } catch (error) {
      toast.error('Failed to clone voice');
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setStep(1);
    setVoiceName('');
    setAudioFile(null);
  };

  return (
    <div className="min-h-screen relative overflow-hidden">
      <Toaster position="top-center" richColors />
      
      {/* Background */}
      <div 
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: 'url(https://images.pexels.com/photos/7086288/pexels-photo-7086288.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940)',
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'blur(20px) brightness(0.2)',
        }}
      />

      {/* Back Button */}
      <button
        data-testid="back-to-dashboard-btn"
        onClick={() => navigate('/dashboard')}
        className="absolute top-6 left-6 z-50 flex items-center gap-2 glass rounded-full px-4 py-2 hover:bg-white/20"
      >
        <ArrowLeft className="w-5 h-5" />
        Back
      </button>

      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex items-center justify-center px-6 py-12">
        <div className="max-w-4xl w-full">
          {/* Header */}
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center mb-12"
          >
            <div className="w-20 h-20 rounded-3xl bg-primary/10 flex items-center justify-center mx-auto mb-6">
              <Mic2 className="w-10 h-10 text-primary" />
            </div>
            <h1 className="text-4xl md:text-5xl font-bold mb-3">Voice Cloning Studio</h1>
            <p className="text-lg text-slate-300">Create your custom AI voice in 3 simple steps</p>
          </motion.div>

          {/* Steps */}
          <div className="flex justify-center mb-12">
            {[1, 2, 3].map((s) => (
              <div key={s} className="flex items-center">
                <div
                  data-testid={`step-indicator-${s}`}
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold ${
                    s === step
                      ? 'bg-primary text-white'
                      : s < step
                      ? 'bg-primary/20 text-primary'
                      : 'bg-white/10 text-slate-500'
                  }`}
                >
                  {s < step ? <CheckCircle className="w-5 h-5" /> : s}
                </div>
                {s < 3 && <div className="w-16 h-1 bg-white/10 mx-2" />}
              </div>
            ))}
          </div>

          {/* Content */}
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
            className="glass rounded-3xl p-8 md:p-12"
          >
            {step === 1 && (
              <div data-testid="upload-step" className="text-center">
                <h2 className="text-2xl font-bold mb-4">Upload Your Voice Sample</h2>
                <p className="text-slate-400 mb-8">Record or upload a 30-60 second audio clip of your voice</p>
                
                <label
                  data-testid="file-upload-area"
                  className="block w-full max-w-md mx-auto border-2 border-dashed border-white/20 rounded-2xl p-12 hover:border-primary/50 cursor-pointer group"
                >
                  <input
                    data-testid="file-input"
                    type="file"
                    accept="audio/*"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <Upload className="w-12 h-12 mx-auto mb-4 text-slate-400 group-hover:text-primary" />
                  <p className="text-slate-300 font-semibold mb-2">Click to upload or drag and drop</p>
                  <p className="text-sm text-slate-500">MP3, WAV, or M4A (max 10MB)</p>
                </label>

                {/* Existing Voices */}
                {voices.length > 0 && (
                  <div className="mt-12">
                    <h3 className="text-lg font-semibold mb-4">Your Voices</h3>
                    <div className="grid gap-3">
                      {voices.map((voice, index) => (
                        <div
                          key={voice.voice_id}
                          data-testid={`voice-item-${index}`}
                          className="flex items-center gap-3 p-4 rounded-xl bg-white/5 hover:bg-white/10"
                        >
                          <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                            <Mic2 className="w-5 h-5 text-primary" />
                          </div>
                          <div className="flex-1">
                            <p className="font-semibold">{voice.name}</p>
                            <p className="text-xs text-slate-500">{voice.provider}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {step === 2 && (
              <form data-testid="name-voice-step" onSubmit={handleSubmit}>
                <h2 className="text-2xl font-bold mb-4">Name Your Voice</h2>
                <p className="text-slate-400 mb-8">Give your AI voice a memorable name</p>
                
                <div className="mb-8">
                  <label className="block text-sm font-medium mb-2">Voice Name</label>
                  <input
                    data-testid="voice-name-input"
                    type="text"
                    value={voiceName}
                    onChange={(e) => setVoiceName(e.target.value)}
                    placeholder="e.g., My Singing Voice"
                    className="w-full rounded-xl bg-slate-950 border-white/10 border h-12 px-4 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                    required
                  />
                </div>

                <div className="flex gap-4">
                  <button
                    data-testid="back-to-upload-btn"
                    type="button"
                    onClick={() => setStep(1)}
                    className="flex-1 rounded-full px-6 py-4 bg-secondary hover:bg-secondary/80 font-semibold"
                  >
                    Back
                  </button>
                  <button
                    data-testid="clone-voice-btn"
                    type="submit"
                    disabled={loading}
                    className="flex-1 rounded-full px-6 py-4 bg-primary hover:bg-primary/90 font-semibold disabled:opacity-50 inline-flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <Loader className="w-5 h-5 animate-spin" />
                        Cloning...
                      </>
                    ) : (
                      'Clone Voice'
                    )}
                  </button>
                </div>
              </form>
            )}

            {step === 3 && (
              <div data-testid="success-step" className="text-center">
                <div className="w-20 h-20 rounded-full bg-green-500/20 flex items-center justify-center mx-auto mb-6">
                  <CheckCircle className="w-10 h-10 text-green-500" />
                </div>
                <h2 className="text-2xl font-bold mb-4">Voice Cloned Successfully!</h2>
                <p className="text-slate-400 mb-8">Your AI voice is ready to use in karaoke mode</p>
                
                <div className="flex gap-4 justify-center">
                  <button
                    data-testid="clone-another-btn"
                    onClick={resetForm}
                    className="rounded-full px-6 py-3 bg-secondary hover:bg-secondary/80 font-semibold"
                  >
                    Clone Another Voice
                  </button>
                  <button
                    data-testid="go-to-dashboard-btn"
                    onClick={() => navigate('/dashboard')}
                    className="rounded-full px-6 py-3 bg-primary hover:bg-primary/90 font-semibold"
                  >
                    Go to Dashboard
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default VoiceStudio;
