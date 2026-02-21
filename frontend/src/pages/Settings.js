import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowLeft, Music, Languages, Volume2, Mic2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { toast, Toaster } from 'sonner';

const Settings = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [language, setLanguage] = useState('en');
  const [volume, setVolume] = useState(80);
  const [autoplay, setAutoplay] = useState(true);

  const languages = [
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Spanish' },
    { code: 'fr', name: 'French' },
    { code: 'de', name: 'German' },
    { code: 'ja', name: 'Japanese' },
    { code: 'ko', name: 'Korean' },
    { code: 'zh', name: 'Chinese' },
  ];

  const saveSettings = () => {
    toast.success('Settings saved successfully!');
  };

  return (
    <div className="min-h-screen">
      <Toaster position="top-center" richColors />
      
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
      <div className="max-w-4xl mx-auto px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <h1 className="text-4xl font-bold mb-2">Settings</h1>
          <p className="text-slate-400 mb-12">Customize your VoxStage experience</p>

          {/* Account Section */}
          <div data-testid="account-section" className="glass rounded-3xl p-6 md:p-8 mb-6">
            <h2 className="text-2xl font-semibold mb-6 flex items-center gap-3">
              <Mic2 className="w-6 h-6 text-primary" />
              Account
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">Name</label>
                <input
                  type="text"
                  value={user?.name || ''}
                  className="w-full rounded-xl bg-slate-950 border-white/10 border h-12 px-4 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                  readOnly
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Email</label>
                <input
                  type="email"
                  value={user?.email || ''}
                  className="w-full rounded-xl bg-slate-950 border-white/10 border h-12 px-4 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                  readOnly
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">Subscription</label>
                <div className="flex items-center justify-between p-4 rounded-xl bg-primary/10 border border-primary/20">
                  <span className="font-semibold capitalize">{user?.subscription_tier || 'Free'} Plan</span>
                  <button className="text-sm text-primary hover:underline">Upgrade</button>
                </div>
              </div>
            </div>
          </div>

          {/* Preferences Section */}
          <div data-testid="preferences-section" className="glass rounded-3xl p-6 md:p-8 mb-6">
            <h2 className="text-2xl font-semibold mb-6 flex items-center gap-3">
              <Languages className="w-6 h-6 text-primary" />
              Preferences
            </h2>
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium mb-2">Default Language</label>
                <select
                  data-testid="language-select"
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="w-full rounded-xl bg-slate-950 border-white/10 border h-12 px-4 focus:border-violet-500 focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                >
                  {languages.map((lang) => (
                    <option key={lang.code} value={lang.code}>{lang.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Volume: {volume}%</label>
                <input
                  data-testid="volume-slider"
                  type="range"
                  min="0"
                  max="100"
                  value={volume}
                  onChange={(e) => setVolume(e.target.value)}
                  className="w-full"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium">Autoplay Next Song</p>
                  <p className="text-sm text-slate-400">Automatically start the next song in queue</p>
                </div>
                <button
                  data-testid="autoplay-toggle"
                  onClick={() => setAutoplay(!autoplay)}
                  className={`w-14 h-8 rounded-full relative ${
                    autoplay ? 'bg-primary' : 'bg-white/10'
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-full bg-white absolute top-1 transition-all ${
                      autoplay ? 'right-1' : 'left-1'
                    }`}
                  />
                </button>
              </div>
            </div>
          </div>

          {/* Save Button */}
          <button
            data-testid="save-settings-btn"
            onClick={saveSettings}
            className="w-full rounded-full px-8 py-4 text-lg font-semibold bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25"
          >
            Save Settings
          </button>
        </motion.div>
      </div>
    </div>
  );
};

export default Settings;
