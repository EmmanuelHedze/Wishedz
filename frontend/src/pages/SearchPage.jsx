import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { 
  Search, ArrowLeft, Music, Globe, Loader2, Sparkles, AlertCircle, Code
} from 'lucide-react';

const SearchPage = () => {
  const navigate = useNavigate();
  const { user, refreshUser, devMode, useMockData } = useAuth();
  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState('en');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const languages = [
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Spanish' },
    { code: 'fr', name: 'French' },
    { code: 'de', name: 'German' },
    { code: 'it', name: 'Italian' },
    { code: 'pt', name: 'Portuguese' },
    { code: 'ja', name: 'Japanese' },
    { code: 'ko', name: 'Korean' },
    { code: 'zh', name: 'Chinese' },
    { code: 'hi', name: 'Hindi' },
    { code: 'ar', name: 'Arabic' },
    { code: 'ru', name: 'Russian' },
    { code: 'nl', name: 'Dutch' },
    { code: 'sv', name: 'Swedish' },
    { code: 'pl', name: 'Polish' },
  ];

  const handleSearch = async (e) => {
    e?.preventDefault();
    
    if (!query.trim()) {
      toast.error('Please enter a search query');
      return;
    }

    if (!devMode && (user?.credits || 0) <= 0) {
      toast.error('No credits remaining. Please purchase more.');
      navigate('/pricing');
      return;
    }

    setLoading(true);
    try {
      // Use demo endpoint if not logged in
      const endpoint = user ? '/songs/search' : '/songs/search-demo';
      const response = await axios.post(
        `${API}${endpoint}`,
        { query: query.trim(), language },
        { withCredentials: true }
      );
      setResult(response.data);
      if (user) await refreshUser();
      toast.success('Song found!');
    } catch (error) {
      console.error('Search error:', error);
      if (error.response?.status === 402) {
        toast.error('Insufficient credits. Please purchase more.');
        navigate('/pricing');
      } else {
        toast.error(error.response?.data?.detail || 'Failed to find song');
      }
    } finally {
      setLoading(false);
    }
  };

  const popularSearches = [
    "Bohemian Rhapsody by Queen",
    "Shape of You Ed Sheeran",
    "Despacito",
    "Hotel California",
    "Billie Jean Michael Jackson"
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <Button
            data-testid="back-btn"
            variant="ghost"
            onClick={() => navigate(user ? '/dashboard' : '/')}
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
            {devMode && !user && (
              <span className="flex items-center gap-1 text-success">
                <Code className="w-4 h-4" />
                {useMockData ? 'Mock Data' : 'Dev Mode'}
              </span>
            )}
            {user && (
              <>
                <span className="text-muted-foreground">Credits:</span>
                <span className="font-semibold text-secondary">{user?.credits || 0}</span>
              </>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="w-24 h-24 rounded-full bg-gradient-to-br from-secondary to-primary flex items-center justify-center mx-auto mb-6 shadow-glow-cyan">
            <Search className="w-12 h-12 text-white" />
          </div>
          <h1 className="font-heading font-bold text-3xl sm:text-4xl mb-4">
            Search Songs
          </h1>
          <p className="text-muted-foreground max-w-lg mx-auto">
            Find any song by name, artist, or description. Get song info in your preferred language!
          </p>
        </motion.div>

        {!result ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="glass p-8">
              <form onSubmit={handleSearch} className="space-y-6">
                <div>
                  <Input
                    data-testid="search-input"
                    type="text"
                    placeholder="Enter song name, artist, or lyrics..."
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    className="bg-surface border-white/10 text-white placeholder:text-muted-foreground focus:border-secondary h-14 text-lg"
                  />
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <Globe className="w-5 h-5 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">Lyrics Language:</span>
                  </div>
                  <Select value={language} onValueChange={setLanguage}>
                    <SelectTrigger 
                      data-testid="language-select"
                      className="w-[180px] bg-surface border-white/10"
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-surface border-white/10">
                      {languages.map((lang) => (
                        <SelectItem key={lang.code} value={lang.code}>
                          {lang.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Popular Searches */}
                <div>
                  <p className="text-sm text-muted-foreground mb-3">Popular searches:</p>
                  <div className="flex flex-wrap gap-2">
                    {popularSearches.map((search, index) => (
                      <button
                        key={index}
                        type="button"
                        onClick={() => setQuery(search)}
                        className="text-xs bg-white/5 hover:bg-white/10 border border-white/10 rounded-full px-3 py-1.5 transition-colors"
                      >
                        {search}
                      </button>
                    ))}
                  </div>
                </div>

                <Button
                  data-testid="search-btn"
                  type="submit"
                  disabled={loading || !query.trim()}
                  className="w-full bg-gradient-to-r from-secondary to-primary hover:opacity-90 rounded-full py-6 text-lg font-semibold"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                      Searching...
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-5 h-5 mr-2" />
                      Search {!devMode && user && '(1 credit)'}
                    </>
                  )}
                </Button>
              </form>

              {!devMode && user && (user?.credits || 0) <= 2 && (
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
                <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-secondary to-primary flex items-center justify-center">
                  <Music className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h2 className="font-heading font-bold text-2xl">{result.title}</h2>
                  <p className="text-muted-foreground">{result.artist}</p>
                  {result.album && (
                    <p className="text-sm text-muted-foreground">Album: {result.album}</p>
                  )}
                  <p className="text-xs text-secondary mt-1">
                    Language: {languages.find(l => l.code === result.language)?.name || result.language}
                  </p>
                </div>
              </div>

              <div className="bg-surface rounded-xl p-6 mb-6">
                <h3 className="font-semibold mb-4">Song Description</h3>
                <p className="text-muted-foreground whitespace-pre-line line-clamp-6">
                  {result.lyrics}
                </p>
              </div>

              <div className="flex gap-4">
                <Button
                  data-testid="view-full-lyrics-btn"
                  onClick={() => navigate(`/song/${result.song_id}`, { state: { song: result } })}
                  className="flex-1 bg-gradient-to-r from-secondary to-primary hover:opacity-90 rounded-full"
                >
                  View Details & AI Sing Along
                </Button>
                <Button
                  data-testid="search-another-btn"
                  variant="outline"
                  onClick={() => {
                    setResult(null);
                    setQuery('');
                  }}
                  className="border-white/20 hover:bg-white/5 rounded-full"
                >
                  Search Another
                </Button>
              </div>
            </Card>
          </motion.div>
        )}
      </main>
    </div>
  );
};

export default SearchPage;
