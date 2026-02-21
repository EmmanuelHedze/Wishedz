import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, Play, Mic2, Settings, LogOut, Music, TrendingUp } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import api from '../utils/api';
import { toast, Toaster } from 'sonner';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [songs, setSongs] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchTrendingSongs();
  }, []);

  const fetchTrendingSongs = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/songs/trending');
      setSongs(response.data.songs || []);
    } catch (error) {
      toast.error('Failed to load songs');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;

    try {
      setLoading(true);
      const response = await api.post('/api/songs/search', { query: searchQuery, limit: 20 });
      setSongs(response.data.songs || []);
    } catch (error) {
      toast.error('Search failed');
    } finally {
      setLoading(false);
    }
  };

  const playSong = (songId) => {
    navigate(`/player/${songId}`);
  };

  return (
    <div className="min-h-screen">
      <Toaster position="top-center" richColors />
      
      {/* Navigation */}
      <nav data-testid="dashboard-nav" className="glass border-b border-white/5 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
              <Mic2 className="w-5 h-5 text-primary" />
            </div>
            <span className="text-xl font-display font-bold">VoxStage</span>
          </div>

          <div className="flex items-center gap-4">
            <button
              data-testid="nav-voice-studio-btn"
              onClick={() => navigate('/voice-studio')}
              className="hover:bg-white/10 rounded-full px-4 py-2 text-slate-300 hover:text-white inline-flex items-center gap-2"
            >
              <Mic2 className="w-4 h-4" />
              Voice Studio
            </button>
            <button
              data-testid="nav-settings-btn"
              onClick={() => navigate('/settings')}
              className="hover:bg-white/10 rounded-full p-2 text-slate-300 hover:text-white"
            >
              <Settings className="w-5 h-5" />
            </button>
            <button
              data-testid="nav-logout-btn"
              onClick={logout}
              className="hover:bg-white/10 rounded-full p-2 text-slate-300 hover:text-white"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-12"
        >
          <h1 className="text-4xl md:text-5xl font-bold mb-3">
            Welcome back, <span className="text-gradient">{user?.name}</span>
          </h1>
          <p className="text-lg text-slate-400">Choose a song and start performing</p>
        </motion.div>

        {/* Search Bar */}
        <motion.form
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          onSubmit={handleSearch}
          className="mb-12"
        >
          <div className="relative max-w-2xl">
            <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
            <input
              data-testid="song-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search for songs, artists, or albums..."
              className="w-full rounded-full bg-slate-900/50 border-white/10 border focus:border-violet-500 focus:ring-violet-500/20 focus:outline-none focus:ring-2 pl-14 pr-6 py-4 text-white placeholder:text-slate-500"
            />
          </div>
        </motion.form>

        {/* Section Title */}
        <div className="flex items-center gap-3 mb-6">
          <TrendingUp className="w-6 h-6 text-primary" />
          <h2 className="text-2xl font-bold">
            {searchQuery ? 'Search Results' : 'Trending Songs'}
          </h2>
        </div>

        {/* Songs Grid */}
        {loading ? (
          <div data-testid="loading-spinner" className="text-center py-20">
            <div className="inline-block w-12 h-12 border-4 border-primary/30 border-t-primary rounded-full animate-spin" />
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
          >
            {songs.map((song, index) => (
              <motion.div
                key={song.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: index * 0.05 }}
                data-testid={`song-card-${index}`}
                className="group relative rounded-3xl overflow-hidden cursor-pointer hover:shadow-2xl hover:shadow-violet-900/20 hover:-translate-y-1"
                onClick={() => playSong(song.id)}
              >
                {/* Album Art */}
                <div className="aspect-square relative overflow-hidden bg-slate-900">
                  <img
                    src={song.image}
                    alt={song.title}
                    className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  
                  {/* Play Button */}
                  <button
                    data-testid={`play-btn-${index}`}
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-14 h-14 rounded-full bg-primary flex items-center justify-center opacity-0 group-hover:opacity-100 scale-75 group-hover:scale-100 shadow-lg shadow-primary/50"
                  >
                    <Play className="w-6 h-6 ml-1" fill="currentColor" />
                  </button>
                </div>

                {/* Song Info */}
                <div className="p-4 bg-slate-900/50 backdrop-blur-sm border-t border-white/5">
                  <h3 className="font-semibold text-white mb-1 truncate">{song.title}</h3>
                  <p className="text-sm text-slate-400 truncate">{song.artist}</p>
                  <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                    <Music className="w-3 h-3" />
                    <span>{Math.floor(song.duration / 60)}:{(song.duration % 60).toString().padStart(2, '0')}</span>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        )}

        {!loading && songs.length === 0 && (
          <div data-testid="no-songs-message" className="text-center py-20">
            <Music className="w-16 h-16 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400 text-lg">No songs found. Try a different search.</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default Dashboard;
