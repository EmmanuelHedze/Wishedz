import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import { 
  ArrowLeft, Music, Heart, Trash2, Loader2, Search
} from 'lucide-react';

const Favorites = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchFavorites();
  }, []);

  const fetchFavorites = async () => {
    try {
      const response = await axios.get(`${API}/favorites`, { withCredentials: true });
      setFavorites(response.data);
    } catch (error) {
      console.error('Fetch favorites error:', error);
      toast.error('Failed to load favorites');
    } finally {
      setLoading(false);
    }
  };

  const removeFavorite = async (songId) => {
    try {
      await axios.delete(`${API}/favorites/${songId}`, { withCredentials: true });
      setFavorites(favorites.filter(f => f.song_id !== songId));
      toast.success('Removed from favorites');
    } catch (error) {
      console.error('Remove favorite error:', error);
      toast.error('Failed to remove');
    }
  };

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
          className="mb-12"
        >
          <div className="flex items-center gap-4 mb-2">
            <Heart className="w-8 h-8 text-accent" />
            <h1 className="font-heading font-bold text-3xl">Your Favorites</h1>
          </div>
          <p className="text-muted-foreground">
            Songs you've saved for quick access
          </p>
        </motion.div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-10 h-10 animate-spin text-primary" />
          </div>
        ) : favorites.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="glass p-12 text-center">
              <Heart className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h2 className="font-heading font-semibold text-xl mb-2">No favorites yet</h2>
              <p className="text-muted-foreground mb-6">
                Start by identifying or searching for songs, then save your favorites!
              </p>
              <div className="flex gap-4 justify-center">
                <Button
                  data-testid="go-hum-btn"
                  onClick={() => navigate('/hum')}
                  className="bg-gradient-to-r from-primary to-accent hover:opacity-90 rounded-full"
                >
                  Hum a Song
                </Button>
                <Button
                  data-testid="go-search-btn"
                  onClick={() => navigate('/search')}
                  variant="outline"
                  className="border-white/20 hover:bg-white/5 rounded-full"
                >
                  <Search className="w-4 h-4 mr-2" />
                  Search Lyrics
                </Button>
              </div>
            </Card>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {favorites.map((song, index) => (
              <motion.div
                key={song.song_id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className="glass p-6 hover:border-primary/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div 
                      className="flex items-center gap-4 flex-1 cursor-pointer"
                      onClick={() => navigate(`/song/${song.song_id}`, { state: { song } })}
                    >
                      <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-accent to-primary flex items-center justify-center shrink-0">
                        <Music className="w-7 h-7 text-white" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-heading font-semibold text-lg truncate">{song.title}</h3>
                        <p className="text-muted-foreground truncate">{song.artist}</p>
                      </div>
                    </div>
                    <Button
                      data-testid={`remove-favorite-${song.song_id}`}
                      variant="ghost"
                      size="icon"
                      onClick={() => removeFavorite(song.song_id)}
                      className="text-muted-foreground hover:text-destructive shrink-0"
                    >
                      <Trash2 className="w-5 h-5" />
                    </Button>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default Favorites;
