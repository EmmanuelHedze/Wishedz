import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Play, Pause, SkipBack, Volume2, Languages, Settings as SettingsIcon, X } from 'lucide-react';
import api from '../utils/api';
import { toast, Toaster } from 'sonner';

const KaraokePlayer = () => {
  const { songId } = useParams();
  const navigate = useNavigate();
  const [song, setSong] = useState(null);
  const [lyrics, setLyrics] = useState(null);
  const [currentLine, setCurrentLine] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [language, setLanguage] = useState('en');
  const [pitch, setPitch] = useState(1.0);
  const [speed, setSpeed] = useState(1.0);

  useEffect(() => {
    fetchSongAndLyrics();
  }, [songId]);

  useEffect(() => {
    if (isPlaying && lyrics?.synced_lyrics) {
      const interval = setInterval(() => {
        setCurrentTime(prev => prev + 0.1);
        
        // Update current line based on time
        const lineIndex = lyrics.synced_lyrics.findIndex((line, index) => {
          const nextLine = lyrics.synced_lyrics[index + 1];
          return currentTime >= line.time && (!nextLine || currentTime < nextLine.time);
        });
        
        if (lineIndex !== -1) setCurrentLine(lineIndex);
      }, 100);

      return () => clearInterval(interval);
    }
  }, [isPlaying, currentTime, lyrics]);

  const fetchSongAndLyrics = async () => {
    try {
      const [songResponse, lyricsResponse] = await Promise.all([
        api.get(`/api/songs/${songId}`),
        api.get(`/api/lyrics/${songId}`)
      ]);
      setSong(songResponse.data);
      setLyrics(lyricsResponse.data);
    } catch (error) {
      toast.error('Failed to load song');
    }
  };

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  const translateLyrics = async () => {
    try {
      const response = await api.post('/api/lyrics/translate', {
        text: lyrics.lyrics,
        target_language: language
      });
      toast.success('Lyrics translated!');
      // Update lyrics with translated text
    } catch (error) {
      toast.error('Translation failed');
    }
  };

  if (!song || !lyrics) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      <Toaster position="top-center" richColors />
      
      {/* Blurred Background */}
      <div 
        className="absolute inset-0 z-0"
        style={{
          backgroundImage: `url(${song.image})`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          filter: 'blur(80px) brightness(0.3)',
        }}
      />

      {/* Close Button */}
      <button
        data-testid="close-player-btn"
        onClick={() => navigate('/dashboard')}
        className="absolute top-6 right-6 z-50 w-12 h-12 rounded-full glass flex items-center justify-center hover:bg-white/20"
      >
        <X className="w-6 h-6" />
      </button>

      {/* Main Content */}
      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-6 py-12">
        {/* Song Info */}
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-8"
        >
          <h1 data-testid="player-song-title" className="text-4xl md:text-5xl font-bold mb-2">{song.title}</h1>
          <p data-testid="player-song-artist" className="text-xl text-slate-300">{song.artist}</p>
        </motion.div>

        {/* Lyrics Display */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6, delay: 0.2 }}
          data-testid="lyrics-container"
          className="max-w-3xl w-full glass rounded-3xl p-8 md:p-12 mb-8 max-h-[50vh] overflow-y-auto"
        >
          {lyrics.synced_lyrics?.map((line, index) => (
            <p
              key={index}
              data-testid={`lyric-line-${index}`}
              className={`text-center mb-4 transition-all duration-300 ${
                index === currentLine
                  ? 'text-4xl font-bold text-gradient scale-110'
                  : index === currentLine - 1 || index === currentLine + 1
                  ? 'text-2xl text-slate-300'
                  : 'text-xl text-slate-500'
              }`}
            >
              {line.text}
            </p>
          ))}
        </motion.div>

        {/* Controls */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.4 }}
          className="glass rounded-3xl p-6 w-full max-w-2xl"
        >
          {/* Main Controls */}
          <div className="flex items-center justify-center gap-6 mb-6">
            <button
              data-testid="skip-back-btn"
              onClick={() => setCurrentTime(Math.max(0, currentTime - 10))}
              className="w-12 h-12 rounded-full hover:bg-white/10 flex items-center justify-center"
            >
              <SkipBack className="w-6 h-6" />
            </button>
            <button
              data-testid="play-pause-btn"
              onClick={togglePlay}
              className="w-16 h-16 rounded-full bg-primary hover:bg-primary/90 flex items-center justify-center shadow-lg shadow-primary/50"
            >
              {isPlaying ? <Pause className="w-8 h-8" fill="currentColor" /> : <Play className="w-8 h-8 ml-1" fill="currentColor" />}
            </button>
            <button
              data-testid="skip-forward-btn"
              onClick={() => setCurrentTime(currentTime + 10)}
              className="w-12 h-12 rounded-full hover:bg-white/10 flex items-center justify-center"
            >
              <SkipBack className="w-6 h-6 rotate-180" />
            </button>
          </div>

          {/* Progress Bar */}
          <div className="mb-6">
            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500 transition-all"
                style={{ width: `${(currentTime / (song.duration || 100)) * 100}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-slate-400 mt-2">
              <span>{Math.floor(currentTime / 60)}:{Math.floor(currentTime % 60).toString().padStart(2, '0')}</span>
              <span>{Math.floor(song.duration / 60)}:{(song.duration % 60).toString().padStart(2, '0')}</span>
            </div>
          </div>

          {/* Additional Controls */}
          <div className="grid grid-cols-3 gap-4">
            <button
              data-testid="language-select-btn"
              onClick={translateLyrics}
              className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-white/10"
            >
              <Languages className="w-5 h-5" />
              <span className="text-xs">Language</span>
            </button>
            <button
              data-testid="pitch-control-btn"
              className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-white/10"
            >
              <SettingsIcon className="w-5 h-5" />
              <span className="text-xs">Pitch</span>
            </button>
            <button
              data-testid="volume-control-btn"
              className="flex flex-col items-center gap-2 p-3 rounded-xl hover:bg-white/10"
            >
              <Volume2 className="w-5 h-5" />
              <span className="text-xs">Volume</span>
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default KaraokePlayer;
