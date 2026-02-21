import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { toast } from 'sonner';
import { 
  ArrowLeft, Music, Heart, HeartOff, Volume2, Play, Pause, 
  Loader2, Sparkles, Download, RefreshCw
} from 'lucide-react';

const SongDetails = () => {
  const navigate = useNavigate();
  const { songId } = useParams();
  const location = useLocation();
  const { user, refreshUser } = useAuth();
  
  const [song, setSong] = useState(location.state?.song || null);
  const [isFavorite, setIsFavorite] = useState(song?.is_favorite || false);
  const [selectedVoice, setSelectedVoice] = useState('nova');
  const [speed, setSpeed] = useState([1.0]);
  const [generating, setGenerating] = useState(false);
  const [audioUrl, setAudioUrl] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef(null);

  const voices = [
    { id: 'alloy', name: 'Alloy', desc: 'Neutral' },
    { id: 'ash', name: 'Ash', desc: 'Clear' },
    { id: 'coral', name: 'Coral', desc: 'Warm' },
    { id: 'echo', name: 'Echo', desc: 'Smooth' },
    { id: 'fable', name: 'Fable', desc: 'Expressive' },
    { id: 'nova', name: 'Nova', desc: 'Energetic' },
    { id: 'onyx', name: 'Onyx', desc: 'Deep' },
    { id: 'sage', name: 'Sage', desc: 'Wise' },
    { id: 'shimmer', name: 'Shimmer', desc: 'Bright' },
  ];

  useEffect(() => {
    // If no song data, we would fetch it - but for now redirect
    if (!song) {
      navigate('/dashboard');
    }
  }, [song, navigate]);

  const toggleFavorite = async () => {
    try {
      if (isFavorite) {
        await axios.delete(`${API}/favorites/${songId}`, { withCredentials: true });
        toast.success('Removed from favorites');
      } else {
        await axios.post(`${API}/favorites/${songId}`, {}, { withCredentials: true });
        toast.success('Added to favorites');
      }
      setIsFavorite(!isFavorite);
    } catch (error) {
      console.error('Favorite error:', error);
      toast.error('Failed to update favorites');
    }
  };

  const generateSingAlong = async () => {
    if ((user?.credits || 0) <= 0) {
      toast.error('No credits remaining. Please purchase more.');
      navigate('/pricing');
      return;
    }

    setGenerating(true);
    try {
      const response = await axios.post(
        `${API}/songs/sing-along-base64`,
        {
          lyrics: song.lyrics,
          voice: selectedVoice,
          speed: speed[0]
        },
        { withCredentials: true }
      );
      
      // Create audio URL from base64
      const audioData = `data:audio/mp3;base64,${response.data.audio}`;
      setAudioUrl(audioData);
      await refreshUser();
      toast.success('AI sing-along generated!');
    } catch (error) {
      console.error('TTS error:', error);
      if (error.response?.status === 402) {
        toast.error('Insufficient credits. Please purchase more.');
        navigate('/pricing');
      } else {
        toast.error(error.response?.data?.detail || 'Failed to generate audio');
      }
    } finally {
      setGenerating(false);
    }
  };

  const togglePlayPause = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    }
  };

  const downloadAudio = () => {
    if (audioUrl) {
      const link = document.createElement('a');
      link.href = audioUrl;
      link.download = `${song.title} - AI Sing Along.mp3`;
      link.click();
    }
  };

  if (!song) return null;

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Button
            data-testid="back-btn"
            variant="ghost"
            onClick={() => navigate(-1)}
            className="gap-2"
          >
            <ArrowLeft className="w-5 h-5" />
            Back
          </Button>
          
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Music className="w-4 h-4 text-white" />
            </div>
            <span className="font-heading font-semibold">HumLyrics</span>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">Credits:</span>
            <span className="font-semibold text-secondary">{user?.credits || 0}</span>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-6 py-12">
        <div className="grid lg:grid-cols-3 gap-8">
          {/* Song Info & Lyrics */}
          <div className="lg:col-span-2">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
            >
              {/* Song Header */}
              <Card className="glass p-8 mb-6">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-glow-md">
                      <Music className="w-10 h-10 text-white" />
                    </div>
                    <div>
                      <h1 className="font-heading font-bold text-2xl sm:text-3xl mb-1">{song.title}</h1>
                      <p className="text-lg text-muted-foreground">{song.artist}</p>
                      {song.album && (
                        <p className="text-sm text-muted-foreground">Album: {song.album}</p>
                      )}
                    </div>
                  </div>
                  <Button
                    data-testid="favorite-btn"
                    variant="ghost"
                    size="icon"
                    onClick={toggleFavorite}
                    className={isFavorite ? 'text-accent' : 'text-muted-foreground'}
                  >
                    {isFavorite ? <Heart className="w-6 h-6 fill-current" /> : <HeartOff className="w-6 h-6" />}
                  </Button>
                </div>
              </Card>

              {/* Song Description */}
              <Card className="glass p-8">
                <h2 className="font-heading font-semibold text-xl mb-6">About This Song</h2>
                <div className="lyrics-container max-h-[60vh] overflow-y-auto pr-4">
                  {song.lyrics.split('\n').map((line, index) => (
                    <p 
                      key={index} 
                      className="lyrics-line text-lg leading-loose"
                    >
                      {line || '\u00A0'}
                    </p>
                  ))}
                </div>
              </Card>
            </motion.div>
          </div>

          {/* AI Sing-Along Panel */}
          <div>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
            >
              <Card className="glass p-8 sticky top-24">
                <h2 className="font-heading font-semibold text-xl mb-6 flex items-center gap-2">
                  <Volume2 className="w-5 h-5 text-secondary" />
                  AI Sing-Along
                </h2>

                {/* Voice Selection */}
                <div className="mb-6">
                  <p className="text-sm text-muted-foreground mb-3">Select Voice:</p>
                  <div className="grid grid-cols-3 gap-2">
                    {voices.map((voice) => (
                      <button
                        key={voice.id}
                        data-testid={`voice-${voice.id}`}
                        onClick={() => setSelectedVoice(voice.id)}
                        className={`voice-option text-center p-2 rounded-lg ${selectedVoice === voice.id ? 'selected' : ''}`}
                      >
                        <div className="font-semibold text-sm">{voice.name}</div>
                        <div className="text-xs text-muted-foreground">{voice.desc}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Speed Control */}
                <div className="mb-6">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-sm text-muted-foreground">Speed: {speed[0].toFixed(1)}x</p>
                  </div>
                  <Slider
                    data-testid="speed-slider"
                    value={speed}
                    onValueChange={setSpeed}
                    min={0.5}
                    max={2.0}
                    step={0.1}
                    className="w-full"
                  />
                </div>

                {/* Generate Button */}
                <Button
                  data-testid="generate-singalong-btn"
                  onClick={generateSingAlong}
                  disabled={generating}
                  className="w-full bg-gradient-to-r from-primary to-accent hover:opacity-90 rounded-full py-6 mb-4"
                >
                  {generating ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 mr-2" />
                      Generate (1 credit)
                    </>
                  )}
                </Button>

                {/* Audio Player */}
                {audioUrl && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-surface rounded-xl p-4"
                  >
                    <audio
                      ref={audioRef}
                      src={audioUrl}
                      onEnded={() => setIsPlaying(false)}
                      className="hidden"
                    />
                    <div className="flex items-center justify-center gap-4">
                      <Button
                        data-testid="play-pause-btn"
                        variant="ghost"
                        size="icon"
                        onClick={togglePlayPause}
                        className="w-12 h-12 rounded-full bg-primary/20 hover:bg-primary/30"
                      >
                        {isPlaying ? (
                          <Pause className="w-6 h-6" />
                        ) : (
                          <Play className="w-6 h-6 ml-1" />
                        )}
                      </Button>
                      <Button
                        data-testid="download-audio-btn"
                        variant="ghost"
                        size="icon"
                        onClick={downloadAudio}
                        className="w-10 h-10 rounded-full"
                      >
                        <Download className="w-5 h-5" />
                      </Button>
                      <Button
                        data-testid="regenerate-btn"
                        variant="ghost"
                        size="icon"
                        onClick={generateSingAlong}
                        disabled={generating}
                        className="w-10 h-10 rounded-full"
                      >
                        <RefreshCw className={`w-5 h-5 ${generating ? 'animate-spin' : ''}`} />
                      </Button>
                    </div>
                  </motion.div>
                )}

                <p className="text-xs text-muted-foreground text-center mt-4">
                  Powered by OpenAI Text-to-Speech
                </p>
              </Card>
            </motion.div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default SongDetails;
