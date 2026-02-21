import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import { 
  Mic, ArrowLeft, Sparkles, Music, AlertCircle, Loader2
} from 'lucide-react';

const HumPage = () => {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleIdentify = async () => {
    if (!description.trim()) {
      toast.error('Please describe the melody first');
      return;
    }

    if ((user?.credits || 0) <= 0) {
      toast.error('No credits remaining. Please purchase more.');
      navigate('/pricing');
      return;
    }

    setLoading(true);
    try {
      const response = await axios.post(
        `${API}/songs/identify`,
        { description: description.trim() },
        { withCredentials: true }
      );
      setResult(response.data);
      await refreshUser();
      toast.success('Song identified!');
    } catch (error) {
      console.error('Identify error:', error);
      if (error.response?.status === 402) {
        toast.error('Insufficient credits. Please purchase more.');
        navigate('/pricing');
      } else {
        toast.error(error.response?.data?.detail || 'Failed to identify song');
      }
    } finally {
      setLoading(false);
    }
  };

  const exampleDescriptions = [
    "A catchy pop song that goes da da da da da with a happy beat",
    "A slow ballad with piano, the chorus sounds like 'I will always'",
    "An upbeat dance song from the 80s with synthesizers",
    "A rock song with heavy guitar riffs, sounds like 'smoke on the water'"
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Button
            data-testid="back-btn"
            variant="ghost"
            onClick={() => navigate('/dashboard')}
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

      <main className="max-w-4xl mx-auto px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center mx-auto mb-6 shadow-glow-lg animate-pulse-glow">
            <Mic className="w-12 h-12 text-white" />
          </div>
          <h1 className="font-heading font-bold text-3xl sm:text-4xl mb-4">
            Describe Your Melody
          </h1>
          <p className="text-muted-foreground max-w-lg mx-auto">
            Type how the song sounds - the melody, rhythm, any words you remember. 
            Our AI will identify it for you!
          </p>
        </motion.div>

        {!result ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="glass p-8">
              <Textarea
                data-testid="melody-description-input"
                placeholder="Describe the melody... e.g., 'A slow song that goes la la la with piano in the background'"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="min-h-[150px] bg-surface border-white/10 text-white placeholder:text-muted-foreground focus:border-primary resize-none mb-6"
              />

              {/* Example Suggestions */}
              <div className="mb-6">
                <p className="text-sm text-muted-foreground mb-3">Try these examples:</p>
                <div className="flex flex-wrap gap-2">
                  {exampleDescriptions.map((example, index) => (
                    <button
                      key={index}
                      onClick={() => setDescription(example)}
                      className="text-xs bg-white/5 hover:bg-white/10 border border-white/10 rounded-full px-3 py-1.5 transition-colors"
                    >
                      {example.substring(0, 40)}...
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-4">
                <Button
                  data-testid="identify-song-btn"
                  onClick={handleIdentify}
                  disabled={loading || !description.trim()}
                  className="flex-1 bg-gradient-to-r from-primary to-accent hover:opacity-90 rounded-full py-6 text-lg font-semibold"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Identifying...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 mr-2" />
                      Identify Song (1 credit)
                    </>
                  )}
                </Button>
              </div>

              {(user?.credits || 0) <= 2 && (
                <div className="mt-4 flex items-center gap-2 text-sm text-amber-400">
                  <AlertCircle className="w-4 h-4" />
                  <span>Low credits! <button onClick={() => navigate('/pricing')} className="underline">Get more</button></span>
                </div>
              )}
            </Card>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="glass p-8">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-primary to-accent flex items-center justify-center">
                  <Music className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h2 className="font-heading font-bold text-2xl">{result.title}</h2>
                  <p className="text-muted-foreground">{result.artist}</p>
                  {result.album && (
                    <p className="text-sm text-muted-foreground">Album: {result.album}</p>
                  )}
                </div>
              </div>

              <div className="bg-surface rounded-xl p-6 mb-6">
                <h3 className="font-semibold mb-4">Lyrics Preview</h3>
                <p className="text-muted-foreground whitespace-pre-line line-clamp-6">
                  {result.lyrics}
                </p>
              </div>

              <div className="flex gap-4">
                <Button
                  data-testid="view-full-lyrics-btn"
                  onClick={() => navigate(`/song/${result.song_id}`, { state: { song: result } })}
                  className="flex-1 bg-gradient-to-r from-primary to-accent hover:opacity-90 rounded-full"
                >
                  View Full Lyrics & Sing Along
                </Button>
                <Button
                  data-testid="try-another-btn"
                  variant="outline"
                  onClick={() => {
                    setResult(null);
                    setDescription('');
                  }}
                  className="border-white/20 hover:bg-white/5 rounded-full"
                >
                  Try Another
                </Button>
              </div>
            </Card>
          </motion.div>
        )}
      </main>
    </div>
  );
};

export default HumPage;
