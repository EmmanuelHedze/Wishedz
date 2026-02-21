import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import { 
  ArrowLeft, Music, Clock, Mic, Search, Volume2, Loader2
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';

const History = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const response = await axios.get(`${API}/history`, { withCredentials: true });
      setHistory(response.data);
    } catch (error) {
      console.error('Fetch history error:', error);
      toast.error('Failed to load history');
    } finally {
      setLoading(false);
    }
  };

  const getActionIcon = (action) => {
    switch (action) {
      case 'hum_identify':
        return <Mic className="w-5 h-5" />;
      case 'lyrics_search':
        return <Search className="w-5 h-5" />;
      case 'sing_along':
        return <Volume2 className="w-5 h-5" />;
      default:
        return <Music className="w-5 h-5" />;
    }
  };

  const getActionLabel = (action) => {
    switch (action) {
      case 'hum_identify':
        return 'Song Identified';
      case 'lyrics_search':
        return 'Lyrics Search';
      case 'sing_along':
        return 'AI Sing-Along';
      default:
        return action;
    }
  };

  const getActionColor = (action) => {
    switch (action) {
      case 'hum_identify':
        return 'from-primary to-accent';
      case 'lyrics_search':
        return 'from-secondary to-primary';
      case 'sing_along':
        return 'from-accent to-secondary';
      default:
        return 'from-primary to-secondary';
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
            <Clock className="w-8 h-8 text-secondary" />
            <h1 className="font-heading font-bold text-3xl">Usage History</h1>
          </div>
          <p className="text-muted-foreground">
            Your recent activity and credit usage
          </p>
        </motion.div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-10 h-10 animate-spin text-primary" />
          </div>
        ) : history.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <Card className="glass p-12 text-center">
              <Clock className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h2 className="font-heading font-semibold text-xl mb-2">No activity yet</h2>
              <p className="text-muted-foreground mb-6">
                Start using HumLyrics to see your history here!
              </p>
              <Button
                data-testid="get-started-btn"
                onClick={() => navigate('/hum')}
                className="bg-gradient-to-r from-primary to-accent hover:opacity-90 rounded-full"
              >
                Get Started
              </Button>
            </Card>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {history.map((item, index) => (
              <motion.div
                key={item.usage_id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
              >
                <Card className="glass p-5">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${getActionColor(item.action)} flex items-center justify-center text-white shrink-0`}>
                      {getActionIcon(item.action)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold">{getActionLabel(item.action)}</span>
                        <span className="text-xs bg-white/10 px-2 py-0.5 rounded-full">
                          -{item.credits_used} credit
                        </span>
                      </div>
                      {item.song_title && (
                        <p className="text-muted-foreground truncate">{item.song_title}</p>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground font-mono shrink-0">
                      {formatDistanceToNow(new Date(item.created_at), { addSuffix: true })}
                    </div>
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

export default History;
