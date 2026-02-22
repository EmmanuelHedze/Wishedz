import { useState, useEffect, useRef, useCallback } from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route, useNavigate, useLocation, useSearchParams } from "react-router-dom";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Radio, Tv, Globe, Languages, Heart, Settings, Play, Pause, 
  Volume2, VolumeX, Search, ChevronRight, Star, Sparkles,
  Headphones, Music, Zap, Crown, Check, ArrowRight, Home as HomeIcon,
  RefreshCw, X, Share2, Copy, Twitter, Facebook, Link2, MessageCircle,
  Key, Gift, Monitor, Layout, SkipBack, SkipForward, Maximize, Minimize,
  Shield
} from "lucide-react";

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Check if TV mode should be default (stored preference or first visit)
const getDefaultViewMode = () => {
  const stored = localStorage.getItem("nordic_view_mode");
  return stored || "tv"; // Default to TV mode
};

// Generate a unique device ID
const getDeviceId = () => {
  let deviceId = localStorage.getItem("nordic_device_id");
  if (!deviceId) {
    deviceId = "device_" + Math.random().toString(36).substr(2, 9);
    localStorage.setItem("nordic_device_id", deviceId);
  }
  return deviceId;
};

const LANGUAGES = {
  en: "English",
  is: "Icelandic", 
  kl: "Greenlandic",
  fo: "Faroese",
  sv: "Swedish",
  da: "Danish",
  no: "Norwegian"
};

// Featured countries for quick filtering
const FEATURED_COUNTRIES = [
  { code: "IS", name: "Iceland" },
  { code: "NO", name: "Norway" },
  { code: "SE", name: "Sweden" },
  { code: "DK", name: "Denmark" },
  { code: "FI", name: "Finland" },
  { code: "GH", name: "Ghana" },
  { code: "NG", name: "Nigeria" },
  { code: "KE", name: "Kenya" },
  { code: "ZA", name: "South Africa" }
];

// Sidebar Navigation
const Sidebar = ({ currentPage, onNavigate }) => {
  const navItems = [
    { id: "home", icon: HomeIcon, label: "Home" },
    { id: "browse", icon: Radio, label: "Browse" },
    { id: "favorites", icon: Heart, label: "Favorites" },
    { id: "premium", icon: Crown, label: "Premium" },
    { id: "settings", icon: Settings, label: "Settings" }
  ];

  return (
    <div className="sidebar" data-testid="sidebar-nav">
      <div className="logo-container">
        <div className="logo-icon">
          <Sparkles className="w-6 h-6 text-primary" />
        </div>
      </div>
      <nav className="sidebar-nav">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id)}
            className={`nav-item ${currentPage === item.id ? "active" : ""}`}
            data-testid={`nav-${item.id}`}
          >
            <item.icon className="w-5 h-5" />
            <span className="nav-label">{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};

// Audio Player Component
const AudioPlayer = ({ station, isPlaying, onPlayPause, volume, onVolumeChange, onTranslate }) => {
  const audioRef = useRef(null);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
  }, [volume]);

  useEffect(() => {
    if (audioRef.current && station) {
      if (isPlaying) {
        audioRef.current.play().catch(e => console.log("Playback failed:", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, station]);

  const toggleMute = () => {
    setIsMuted(!isMuted);
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
    }
  };

  if (!station) return null;

  return (
    <motion.div 
      className="player-bar"
      initial={{ y: 100 }}
      animate={{ y: 0 }}
      data-testid="audio-player"
    >
      <audio 
        ref={audioRef} 
        src={station.url_resolved || station.url}
        crossOrigin="anonymous"
      />
      
      <div className="player-info">
        <div className="player-artwork">
          {station.favicon ? (
            <img src={station.favicon} alt="" className="w-full h-full object-cover" />
          ) : (
            <Radio className="w-6 h-6 text-primary" />
          )}
        </div>
        <div className="player-details">
          <h4 className="player-title">{station.name}</h4>
          <p className="player-subtitle">{station.country || "Unknown"}</p>
        </div>
      </div>

      <div className="player-controls">
        <div className="visualizer">
          {[...Array(5)].map((_, i) => (
            <div 
              key={i} 
              className={`visualizer-bar ${isPlaying ? "animate" : ""}`}
              style={{ animationDelay: `${i * 0.1}s` }}
            />
          ))}
        </div>
        
        <button 
          onClick={onPlayPause}
          className="play-button"
          data-testid="play-pause-btn"
        >
          {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
        </button>
      </div>

      <div className="player-actions">
        <button 
          onClick={onTranslate}
          className="translate-btn"
          data-testid="translate-btn"
        >
          <Languages className="w-5 h-5" />
          <span>Translate</span>
        </button>
        
        <div className="volume-control">
          <button onClick={toggleMute} className="volume-btn">
            {isMuted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
          </button>
          <input
            type="range"
            min="0"
            max="100"
            value={isMuted ? 0 : volume}
            onChange={(e) => onVolumeChange(parseInt(e.target.value))}
            className="volume-slider"
            data-testid="volume-slider"
          />
        </div>
      </div>
    </motion.div>
  );
};

// TV/Tube Mode Component - Immersive Streaming Interface
const TvMode = ({ 
  stations, 
  currentStation, 
  isPlaying, 
  onPlay, 
  onPlayPause, 
  volume, 
  onVolumeChange,
  favorites,
  onToggleFavorite,
  onExitTvMode,
  userSettings 
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showControls, setShowControls] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const audioRef = useRef(null);
  const controlsTimeout = useRef(null);
  const containerRef = useRef(null);

  // Filter to featured regions (Nordic + African)
  const featuredStations = stations.filter(s => 
    ["IS", "NO", "SE", "DK", "FI", "FO", "GL", "GH", "NG", "KE", "ZA"].includes(s.countrycode)
  );
  const displayStations = featuredStations.length > 0 ? featuredStations : stations.slice(0, 20);

  useEffect(() => {
    if (currentStation) {
      const idx = displayStations.findIndex(s => s.stationuuid === currentStation.stationuuid);
      if (idx !== -1) setCurrentIndex(idx);
    }
  }, [currentStation, displayStations]);

  useEffect(() => {
    if (audioRef.current && displayStations[currentIndex]) {
      const station = displayStations[currentIndex];
      audioRef.current.src = station.url_resolved || station.url;
      if (isPlaying) {
        audioRef.current.play().catch(e => console.log("Playback failed:", e));
      }
    }
  }, [currentIndex, displayStations, isPlaying]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume / 100;
    }
  }, [volume]);

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeout.current) clearTimeout(controlsTimeout.current);
    controlsTimeout.current = setTimeout(() => setShowControls(false), 3000);
  };

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : displayStations.length - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev < displayStations.length - 1 ? prev + 1 : 0));
  };

  const handleStationClick = (index) => {
    setCurrentIndex(index);
    onPlay(displayStations[index]);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      containerRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const activeStation = displayStations[currentIndex];
  const isFavorite = activeStation && favorites.some(f => f.station_id === activeStation.stationuuid);

  return (
    <div 
      ref={containerRef}
      className="tv-mode" 
      onMouseMove={handleMouseMove}
      data-testid="tv-mode"
    >
      <audio ref={audioRef} />
      
      {/* Background Visualization */}
      <div className="tv-background">
        {activeStation?.favicon ? (
          <img src={activeStation.favicon} alt="" className="tv-bg-image" />
        ) : (
          <div className="tv-bg-gradient" />
        )}
        <div className="tv-bg-overlay" />
      </div>

      {/* Admin Badge */}
      {userSettings?.is_admin && (
        <div className="admin-badge" data-testid="admin-badge">
          <Shield className="w-4 h-4" />
          <span>Admin Access</span>
        </div>
      )}

      {/* Main Content */}
      <div className="tv-content">
        {/* Now Playing */}
        <motion.div 
          className="tv-now-playing"
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          key={activeStation?.stationuuid}
        >
          <div className="tv-station-artwork">
            {activeStation?.favicon ? (
              <img src={activeStation.favicon} alt="" />
            ) : (
              <div className="tv-artwork-placeholder">
                <Tv className="w-20 h-20" />
              </div>
            )}
            {isPlaying && (
              <div className="tv-visualizer">
                {[...Array(12)].map((_, i) => (
                  <div key={i} className="tv-bar" style={{ animationDelay: `${i * 0.05}s` }} />
                ))}
              </div>
            )}
          </div>
          
          <div className="tv-station-info">
            <h1 className="tv-station-name">{activeStation?.name || "Select a Station"}</h1>
            <p className="tv-station-meta">
              {activeStation?.country && <span className="tv-country">{activeStation.country}</span>}
              {activeStation?.language && <span className="tv-language">{activeStation.language}</span>}
            </p>
            {activeStation?.tags && (
              <div className="tv-tags">
                {activeStation.tags.split(",").slice(0, 3).map((tag, i) => (
                  <span key={i} className="tv-tag">{tag.trim()}</span>
                ))}
              </div>
            )}
          </div>
        </motion.div>

        {/* Channel List */}
        <div className="tv-channel-list">
          <h3>Channels</h3>
          <div className="tv-channels">
            {displayStations.slice(0, 12).map((station, idx) => (
              <button
                key={station.stationuuid}
                className={`tv-channel ${idx === currentIndex ? "active" : ""}`}
                onClick={() => handleStationClick(idx)}
                data-testid={`tv-channel-${idx}`}
              >
                <span className="tv-channel-num">{String(idx + 1).padStart(2, "0")}</span>
                <span className="tv-channel-name">{station.name}</span>
                {station.countrycode && (
                  <span className="tv-channel-flag">{station.countrycode}</span>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Controls Overlay */}
      <motion.div 
        className={`tv-controls ${showControls ? "visible" : ""}`}
        initial={{ opacity: 0 }}
        animate={{ opacity: showControls ? 1 : 0 }}
      >
        {/* Top Bar */}
        <div className="tv-top-bar">
          <button onClick={onExitTvMode} className="tv-exit-btn" data-testid="exit-tv-mode">
            <Layout className="w-5 h-5" />
            <span>Exit TV Mode</span>
          </button>
          
          <div className="tv-logo">
            <Sparkles className="w-6 h-6 text-primary" />
            <span>Nordic Stream TV</span>
          </div>

          <button onClick={toggleFullscreen} className="tv-fullscreen-btn">
            {isFullscreen ? <Minimize className="w-5 h-5" /> : <Maximize className="w-5 h-5" />}
          </button>
        </div>

        {/* Bottom Controls */}
        <div className="tv-bottom-controls">
          <button onClick={handlePrev} className="tv-nav-btn">
            <SkipBack className="w-6 h-6" />
          </button>
          
          <button 
            onClick={() => {
              if (activeStation) {
                onPlay(activeStation);
                onPlayPause();
              }
            }}
            className="tv-play-btn"
            data-testid="tv-play-btn"
          >
            {isPlaying ? <Pause className="w-10 h-10" /> : <Play className="w-10 h-10 ml-1" />}
          </button>
          
          <button onClick={handleNext} className="tv-nav-btn">
            <SkipForward className="w-6 h-6" />
          </button>

          <div className="tv-volume">
            <Volume2 className="w-5 h-5" />
            <input
              type="range"
              min="0"
              max="100"
              value={volume}
              onChange={(e) => onVolumeChange(parseInt(e.target.value))}
              className="tv-volume-slider"
            />
          </div>

          <button 
            onClick={() => activeStation && onToggleFavorite(activeStation)}
            className={`tv-fav-btn ${isFavorite ? "active" : ""}`}
          >
            <Heart className={`w-5 h-5 ${isFavorite ? "fill-current" : ""}`} />
          </button>
        </div>
      </motion.div>
    </div>
  );
};

// Share Modal Component
const ShareModal = ({ isOpen, onClose, station }) => {
  const [copied, setCopied] = useState(false);
  
  if (!isOpen || !station) return null;

  const shareUrl = `${window.location.origin}/station/${station.stationuuid}`;
  const shareText = `🎧 Listening to ${station.name} on Nordic Stream! ${station.country ? `📍 ${station.country}` : ""}\n\nDiscover Scandinavian & global radio with real-time translations.`;
  
  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  };

  const shareToTwitter = () => {
    const url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
    window.open(url, "_blank", "width=550,height=420");
  };

  const shareToFacebook = () => {
    const url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareText)}`;
    window.open(url, "_blank", "width=550,height=420");
  };

  const shareToWhatsApp = () => {
    const url = `https://wa.me/?text=${encodeURIComponent(shareText + "\n" + shareUrl)}`;
    window.open(url, "_blank");
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `${station.name} - Nordic Stream`,
          text: shareText,
          url: shareUrl
        });
      } catch (err) {
        if (err.name !== "AbortError") {
          console.error("Share failed:", err);
        }
      }
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <motion.div 
        className="share-modal"
        onClick={(e) => e.stopPropagation()}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        data-testid="share-modal"
      >
        <div className="modal-header">
          <h2>
            <Share2 className="w-5 h-5 text-primary" />
            Share Station
          </h2>
          <button onClick={onClose} className="close-btn">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="modal-body">
          {/* Station Preview Card */}
          <div className="share-preview-card" data-testid="share-preview">
            <div className="share-preview-artwork">
              {station.favicon ? (
                <img src={station.favicon} alt="" />
              ) : (
                <Radio className="w-10 h-10 text-primary" />
              )}
            </div>
            <div className="share-preview-info">
              <h3>{station.name}</h3>
              <p>{station.country || "Unknown"} {station.language && `• ${station.language}`}</p>
            </div>
          </div>

          {/* Share Options */}
          <div className="share-options">
            <button onClick={handleCopyLink} className="share-option" data-testid="share-copy">
              {copied ? <Check className="w-5 h-5 text-green-400" /> : <Copy className="w-5 h-5" />}
              <span>{copied ? "Copied!" : "Copy Link"}</span>
            </button>
            
            <button onClick={shareToTwitter} className="share-option twitter" data-testid="share-twitter">
              <Twitter className="w-5 h-5" />
              <span>Twitter / X</span>
            </button>
            
            <button onClick={shareToFacebook} className="share-option facebook" data-testid="share-facebook">
              <Facebook className="w-5 h-5" />
              <span>Facebook</span>
            </button>
            
            <button onClick={shareToWhatsApp} className="share-option whatsapp" data-testid="share-whatsapp">
              <MessageCircle className="w-5 h-5" />
              <span>WhatsApp</span>
            </button>

            {navigator.share && (
              <button onClick={handleNativeShare} className="share-option native" data-testid="share-native">
                <Share2 className="w-5 h-5" />
                <span>More Options</span>
              </button>
            )}
          </div>

          {/* Link Display */}
          <div className="share-link-box">
            <Link2 className="w-4 h-4 text-muted" />
            <input type="text" readOnly value={shareUrl} className="share-link-input" />
          </div>
        </div>
      </motion.div>
    </div>
  );
};

// Station Card Component
const StationCard = ({ station, onPlay, isFavorite, onToggleFavorite, isCurrentPlaying, onShare }) => {
  return (
    <motion.div 
      className={`station-card ${isCurrentPlaying ? "playing" : ""}`}
      whileHover={{ y: -4, scale: 1.02 }}
      transition={{ duration: 0.2 }}
      data-testid={`station-card-${station.stationuuid}`}
    >
      <div className="station-artwork">
        {station.favicon ? (
          <img src={station.favicon} alt="" className="w-full h-full object-cover" />
        ) : (
          <div className="station-artwork-placeholder">
            <Radio className="w-8 h-8 text-primary" />
          </div>
        )}
        <button 
          className="station-play-btn"
          onClick={() => onPlay(station)}
          data-testid={`play-station-${station.stationuuid}`}
        >
          {isCurrentPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
        </button>
      </div>
      
      <div className="station-info">
        <h3 className="station-name">{station.name}</h3>
        <p className="station-meta">
          {station.country && <span>{station.country}</span>}
          {station.language && <span> • {station.language}</span>}
        </p>
        {station.tags && (
          <div className="station-tags">
            {station.tags.split(",").slice(0, 2).map((tag, i) => (
              <span key={i} className="tag">{tag.trim()}</span>
            ))}
          </div>
        )}
      </div>

      <div className="station-actions">
        <button 
          className="share-btn"
          onClick={() => onShare(station)}
          data-testid={`share-${station.stationuuid}`}
        >
          <Share2 className="w-4 h-4" />
        </button>
        <button 
          className={`favorite-btn ${isFavorite ? "active" : ""}`}
          onClick={() => onToggleFavorite(station)}
          data-testid={`favorite-${station.stationuuid}`}
        >
          <Heart className={`w-5 h-5 ${isFavorite ? "fill-current" : ""}`} />
        </button>
      </div>
    </motion.div>
  );
};

// Home Page
const HomePage = ({ stations, loading, onPlay, currentStation, isPlaying, favorites, onToggleFavorite, userSettings, onShare }) => {
  const featuredStations = stations.slice(0, 6);
  const nordicStations = stations.filter(s => 
    ["IS", "NO", "SE", "DK", "FI", "FO", "GL"].includes(s.countrycode)
  ).slice(0, 4);
  const africanStations = stations.filter(s => 
    ["GH", "NG", "KE", "ZA"].includes(s.countrycode)
  ).slice(0, 4);

  return (
    <div className="page-content" data-testid="home-page">
      {/* Hero Section */}
      <div className="hero-section">
        <div className="hero-bg" />
        <div className="hero-content">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="hero-title">
              <span className="gradient-text">Nordic Stream</span>
            </h1>
            <p className="hero-subtitle">
              Listen to radio stations from across Scandinavia, Africa, and beyond. 
              Real-time translations in 7 languages.
            </p>
            {!userSettings?.is_premium && (
              <a href="/premium" className="hero-cta" data-testid="hero-cta">
                <Crown className="w-5 h-5" />
                <span>Unlock Premium</span>
                <ArrowRight className="w-4 h-4" />
              </a>
            )}
          </motion.div>
        </div>
        <div className="hero-overlay" />
      </div>

      {/* Featured Stations */}
      <section className="section">
        <div className="section-header">
          <h2 className="section-title">
            <Zap className="w-5 h-5 text-primary" />
            Featured Stations
          </h2>
        </div>
        
        {loading ? (
          <div className="loading-grid">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="skeleton-card" />
            ))}
          </div>
        ) : (
          <div className="stations-grid">
            {featuredStations.map((station) => (
              <StationCard
                key={station.stationuuid}
                station={station}
                onPlay={onPlay}
                isFavorite={favorites.some(f => f.station_id === station.stationuuid)}
                onToggleFavorite={onToggleFavorite}
                isCurrentPlaying={currentStation?.stationuuid === station.stationuuid && isPlaying}
                onShare={onShare}
              />
            ))}
          </div>
        )}
      </section>

      {/* Nordic Stations */}
      {nordicStations.length > 0 && (
        <section className="section">
          <div className="section-header">
            <h2 className="section-title">
              <Globe className="w-5 h-5 text-secondary" />
              Nordic Highlights
            </h2>
          </div>
          <div className="stations-grid">
            {nordicStations.map((station) => (
              <StationCard
                key={station.stationuuid}
                station={station}
                onPlay={onPlay}
                isFavorite={favorites.some(f => f.station_id === station.stationuuid)}
                onToggleFavorite={onToggleFavorite}
                isCurrentPlaying={currentStation?.stationuuid === station.stationuuid && isPlaying}
                onShare={onShare}
              />
            ))}
          </div>
        </section>
      )}

      {/* African Stations */}
      {africanStations.length > 0 && (
        <section className="section">
          <div className="section-header">
            <h2 className="section-title">
              <Globe className="w-5 h-5 text-aurora-green" />
              African Vibes
            </h2>
          </div>
          <div className="stations-grid">
            {africanStations.map((station) => (
              <StationCard
                key={station.stationuuid}
                station={station}
                onPlay={onPlay}
                isFavorite={favorites.some(f => f.station_id === station.stationuuid)}
                onToggleFavorite={onToggleFavorite}
                isCurrentPlaying={currentStation?.stationuuid === station.stationuuid && isPlaying}
                onShare={onShare}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

// Browse Page
const BrowsePage = ({ onPlay, currentStation, isPlaying, favorites, onToggleFavorite, onShare }) => {
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCountry, setSelectedCountry] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState("");
  const [countries, setCountries] = useState([]);

  const fetchStations = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (searchQuery) params.append("name", searchQuery);
      if (selectedCountry) params.append("countrycode", selectedCountry);
      if (selectedLanguage) params.append("language", selectedLanguage);
      params.append("limit", "50");
      
      const response = await axios.get(`${API}/stations/search?${params.toString()}`);
      setStations(response.data);
    } catch (e) {
      console.error("Error fetching stations:", e);
    }
    setLoading(false);
  }, [searchQuery, selectedCountry, selectedLanguage]);

  useEffect(() => {
    fetchStations();
  }, [fetchStations]);

  useEffect(() => {
    const fetchCountries = async () => {
      try {
        const response = await axios.get(`${API}/stations/countries`);
        const sorted = response.data.sort((a, b) => b.stationcount - a.stationcount);
        setCountries(sorted.slice(0, 50));
      } catch (e) {
        console.error("Error fetching countries:", e);
      }
    };
    fetchCountries();
  }, []);

  return (
    <div className="page-content" data-testid="browse-page">
      <h1 className="page-title">Browse Stations</h1>
      
      <div className="filters-bar">
        <div className="search-container">
          <Search className="search-icon" />
          <input
            type="text"
            placeholder="Search stations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
            data-testid="search-input"
          />
        </div>
        
        <select 
          value={selectedCountry}
          onChange={(e) => setSelectedCountry(e.target.value)}
          className="filter-select"
          data-testid="country-filter"
        >
          <option value="">All Countries</option>
          <optgroup label="Featured Countries">
            {FEATURED_COUNTRIES.map((c) => (
              <option key={c.code} value={c.code}>{c.name}</option>
            ))}
          </optgroup>
          <optgroup label="All Countries">
            {countries.map((c) => (
              <option key={c.name} value={c.iso_3166_1}>
                {c.name} ({c.stationcount})
              </option>
            ))}
          </optgroup>
        </select>

        <select
          value={selectedLanguage}
          onChange={(e) => setSelectedLanguage(e.target.value)}
          className="filter-select"
          data-testid="language-filter"
        >
          <option value="">All Languages</option>
          {Object.entries(LANGUAGES).map(([code, name]) => (
            <option key={code} value={name.toLowerCase()}>{name}</option>
          ))}
        </select>

        <button onClick={fetchStations} className="refresh-btn">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {loading ? (
        <div className="loading-grid">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="skeleton-card" />
          ))}
        </div>
      ) : stations.length === 0 ? (
        <div className="empty-state">
          <Radio className="w-16 h-16 text-muted" />
          <p>No stations found. Try adjusting your filters.</p>
        </div>
      ) : (
        <div className="stations-grid">
          {stations.map((station) => (
            <StationCard
              key={station.stationuuid}
              station={station}
              onPlay={onPlay}
              isFavorite={favorites.some(f => f.station_id === station.stationuuid)}
              onToggleFavorite={onToggleFavorite}
              isCurrentPlaying={currentStation?.stationuuid === station.stationuuid && isPlaying}
              onShare={onShare}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// Favorites Page
const FavoritesPage = ({ favorites, onPlay, currentStation, isPlaying, onToggleFavorite, onShare }) => {
  const favStations = favorites.map(f => ({
    stationuuid: f.station_id,
    name: f.station_name,
    url: f.station_url,
    favicon: f.favicon
  }));

  return (
    <div className="page-content" data-testid="favorites-page">
      <h1 className="page-title">
        <Heart className="w-6 h-6 text-red-400 mr-3" />
        Your Favorites
      </h1>
      
      {favStations.length === 0 ? (
        <div className="empty-state">
          <Heart className="w-16 h-16 text-muted" />
          <h3>No favorites yet</h3>
          <p>Start adding stations to your favorites by clicking the heart icon.</p>
        </div>
      ) : (
        <div className="stations-grid">
          {favStations.map((station) => (
            <StationCard
              key={station.stationuuid}
              station={station}
              onPlay={onPlay}
              isFavorite={true}
              onToggleFavorite={onToggleFavorite}
              isCurrentPlaying={currentStation?.stationuuid === station.stationuuid && isPlaying}
              onShare={onShare}
            />
          ))}
        </div>
      )}
    </div>
  );
};

// Premium Page
const PremiumPage = ({ userSettings }) => {
  const [packages, setPackages] = useState({});
  const [loading, setLoading] = useState(false);
  const [selectedPackage, setSelectedPackage] = useState(null);

  useEffect(() => {
    const fetchPackages = async () => {
      try {
        const response = await axios.get(`${API}/packages`);
        setPackages(response.data);
      } catch (e) {
        console.error("Error fetching packages:", e);
      }
    };
    fetchPackages();
  }, []);

  const handlePurchase = async (packageId) => {
    setLoading(true);
    setSelectedPackage(packageId);
    try {
      const response = await axios.post(`${API}/checkout/create`, {
        package_id: packageId,
        origin_url: window.location.origin,
        device_id: getDeviceId()
      });
      window.location.href = response.data.checkout_url;
    } catch (e) {
      console.error("Error creating checkout:", e);
      alert("Failed to start checkout. Please try again.");
    }
    setLoading(false);
  };

  if (userSettings?.is_premium) {
    return (
      <div className="page-content" data-testid="premium-page">
        <div className="premium-active">
          <Crown className="w-16 h-16 text-yellow-400" />
          <h1>You're Premium!</h1>
          <p>Enjoy all premium features with your {userSettings.premium_package} plan.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="page-content premium-page" data-testid="premium-page">
      <div className="premium-header">
        <h1 className="premium-title">
          <Crown className="w-8 h-8 text-yellow-400" />
          <span className="gradient-text">Go Premium</span>
        </h1>
        <p className="premium-subtitle">
          Unlock the full Nordic Stream experience with a one-time purchase
        </p>
      </div>

      <div className="packages-grid">
        {Object.entries(packages).map(([id, pkg]) => (
          <motion.div
            key={id}
            className={`package-card ${id === "pro" ? "featured" : ""}`}
            whileHover={{ scale: 1.03 }}
            data-testid={`package-${id}`}
          >
            {id === "pro" && <div className="package-badge">Most Popular</div>}
            <h3 className="package-name">{pkg.name}</h3>
            <div className="package-price">
              <span className="currency">$</span>
              <span className="amount">{pkg.price}</span>
              <span className="period">one-time</span>
            </div>
            <ul className="package-features">
              {pkg.features.map((feature, i) => (
                <li key={i}>
                  <Check className="w-4 h-4 text-green-400" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
            <button
              onClick={() => handlePurchase(id)}
              disabled={loading}
              className="package-btn"
              data-testid={`buy-${id}`}
            >
              {loading && selectedPackage === id ? (
                <RefreshCw className="w-5 h-5 animate-spin" />
              ) : (
                <>
                  <span>Get {pkg.name}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </motion.div>
        ))}
      </div>

      <div className="payment-methods">
        <p>Secure payment via</p>
        <div className="payment-icons">
          <span className="payment-badge">Stripe</span>
          <span className="payment-badge">PayPal</span>
        </div>
      </div>
    </div>
  );
};

// Success Page
const SuccessPage = () => {
  const [searchParams] = useSearchParams();
  const [status, setStatus] = useState("checking");
  const sessionId = searchParams.get("session_id");
  const pollCount = useRef(0);

  useEffect(() => {
    const checkPayment = async () => {
      if (!sessionId) {
        setStatus("error");
        return;
      }

      try {
        const response = await axios.get(`${API}/checkout/status/${sessionId}`);
        if (response.data.payment_status === "paid") {
          setStatus("success");
        } else if (pollCount.current < 5) {
          pollCount.current++;
          setTimeout(checkPayment, 2000);
        } else {
          setStatus("pending");
        }
      } catch (e) {
        console.error("Error checking payment:", e);
        setStatus("error");
      }
    };

    checkPayment();
  }, [sessionId]);

  return (
    <div className="page-content success-page" data-testid="success-page">
      <motion.div
        className="success-card"
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
      >
        {status === "checking" && (
          <>
            <RefreshCw className="w-16 h-16 text-primary animate-spin" />
            <h1>Processing Payment...</h1>
            <p>Please wait while we confirm your purchase.</p>
          </>
        )}
        {status === "success" && (
          <>
            <div className="success-icon">
              <Check className="w-12 h-12 text-white" />
            </div>
            <h1>Payment Successful!</h1>
            <p>Welcome to Nordic Stream Premium. Enjoy all features!</p>
            <a href="/" className="success-cta">
              Start Listening
              <ArrowRight className="w-4 h-4" />
            </a>
          </>
        )}
        {status === "pending" && (
          <>
            <RefreshCw className="w-16 h-16 text-yellow-400" />
            <h1>Payment Processing</h1>
            <p>Your payment is being processed. Check back shortly.</p>
          </>
        )}
        {status === "error" && (
          <>
            <X className="w-16 h-16 text-red-400" />
            <h1>Something Went Wrong</h1>
            <p>We couldn't verify your payment. Please contact support.</p>
          </>
        )}
      </motion.div>
    </div>
  );
};

// Settings Page
const SettingsPage = ({ userSettings, onUpdateSettings, onDemoAccess }) => {
  const [language, setLanguage] = useState(userSettings?.preferred_language || "en");
  const [demoCode, setDemoCode] = useState("");
  const [demoLoading, setDemoLoading] = useState(false);
  const [demoError, setDemoError] = useState("");
  const [demoSuccess, setDemoSuccess] = useState(false);

  const handleLanguageChange = async (newLang) => {
    setLanguage(newLang);
    await onUpdateSettings({ preferred_language: newLang });
  };

  const handleDemoActivate = async () => {
    if (!demoCode.trim()) {
      setDemoError("Please enter an access code");
      return;
    }
    setDemoLoading(true);
    setDemoError("");
    try {
      await onDemoAccess(demoCode);
      setDemoSuccess(true);
      setDemoCode("");
    } catch (e) {
      setDemoError(e.response?.data?.detail || "Invalid access code");
    }
    setDemoLoading(false);
  };

  return (
    <div className="page-content" data-testid="settings-page">
      <h1 className="page-title">
        <Settings className="w-6 h-6 text-primary mr-3" />
        Settings
      </h1>

      <div className="settings-section">
        <h2>Preferred Language</h2>
        <p className="settings-desc">Choose your preferred language for translations</p>
        <div className="language-grid">
          {Object.entries(LANGUAGES).map(([code, name]) => (
            <button
              key={code}
              onClick={() => handleLanguageChange(code)}
              className={`language-btn ${language === code ? "active" : ""}`}
              data-testid={`lang-${code}`}
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div className="settings-section">
        <h2>Account Status</h2>
        <div className="status-card">
          {userSettings?.is_premium ? (
            <>
              <Crown className="w-8 h-8 text-yellow-400" />
              <div>
                <h3>Premium Member</h3>
                <p>Plan: {userSettings.premium_package === "demo" ? "Demo Access" : userSettings.premium_package}</p>
              </div>
            </>
          ) : (
            <>
              <Headphones className="w-8 h-8 text-muted" />
              <div>
                <h3>Free Account</h3>
                <p>Upgrade to premium for more features</p>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Demo Access Section */}
      {!userSettings?.is_premium && (
        <div className="settings-section demo-section">
          <h2>
            <Gift className="w-5 h-5 text-aurora-green inline mr-2" />
            Demo Access
          </h2>
          <p className="settings-desc">
            Enter your demo access code to unlock all premium features for testing
          </p>
          
          {demoSuccess ? (
            <div className="demo-success" data-testid="demo-success">
              <Check className="w-5 h-5 text-green-400" />
              <span>{userSettings?.is_admin ? "Admin access activated! Permanent premium access granted." : "Demo access activated! Refresh the page to see changes."}</span>
            </div>
          ) : (
            <div className="demo-form">
              <input
                type="text"
                value={demoCode}
                onChange={(e) => setDemoCode(e.target.value.toUpperCase())}
                placeholder="Enter access code"
                className="demo-input"
                data-testid="demo-code-input"
              />
              <button
                onClick={handleDemoActivate}
                disabled={demoLoading}
                className="demo-btn"
                data-testid="demo-activate-btn"
              >
                {demoLoading ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Key className="w-4 h-4" />}
                <span>{demoLoading ? "Activating..." : "Activate"}</span>
              </button>
            </div>
          )}
          
          {demoError && (
            <p className="demo-error" data-testid="demo-error">{demoError}</p>
          )}
          
          <p className="demo-hint">
            Admin codes: <code>ADMIN2026</code> or <code>MASTERKEY</code> (permanent access)
          </p>
        </div>
      )}
    </div>
  );
};

// Translation Modal
const TranslationModal = ({ isOpen, onClose, station, userSettings }) => {
  const [text, setText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [loading, setLoading] = useState(false);
  const [targetLang, setTargetLang] = useState(userSettings?.preferred_language || "en");

  const handleTranslate = async () => {
    if (!text.trim()) return;
    setLoading(true);
    try {
      const response = await axios.post(`${API}/translate`, {
        text: text,
        target_language: targetLang
      });
      setTranslatedText(response.data.translated_text);
    } catch (e) {
      console.error("Translation error:", e);
      setTranslatedText("Translation failed. Please try again.");
    }
    setLoading(false);
  };

  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <motion.div 
        className="translation-modal"
        onClick={(e) => e.stopPropagation()}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        data-testid="translation-modal"
      >
        <div className="modal-header">
          <h2>
            <Languages className="w-5 h-5 text-primary" />
            Real-time Translation
          </h2>
          <button onClick={onClose} className="close-btn">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="modal-body">
          <p className="modal-info">
            Enter text to translate from {station?.name || "the current station"}
          </p>

          <select
            value={targetLang}
            onChange={(e) => setTargetLang(e.target.value)}
            className="lang-select"
          >
            {Object.entries(LANGUAGES).map(([code, name]) => (
              <option key={code} value={code}>{name}</option>
            ))}
          </select>

          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Enter text to translate..."
            className="translate-input"
            data-testid="translate-input"
          />

          <button 
            onClick={handleTranslate}
            disabled={loading || !text.trim()}
            className="translate-btn-modal"
            data-testid="translate-submit"
          >
            {loading ? <RefreshCw className="w-5 h-5 animate-spin" /> : "Translate"}
          </button>

          {translatedText && (
            <div className="translation-result" data-testid="translation-result">
              <h4>Translation:</h4>
              <p>{translatedText}</p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
};

// Main App Component
const AppContent = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [currentPage, setCurrentPage] = useState("home");
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentStation, setCurrentStation] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(70);
  const [favorites, setFavorites] = useState([]);
  const [userSettings, setUserSettings] = useState(null);
  const [showTranslation, setShowTranslation] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [shareStation, setShareStation] = useState(null);
  const [viewMode, setViewMode] = useState(getDefaultViewMode()); // "tv" or "standard"

  const deviceId = getDeviceId();

  // Save view mode preference
  const handleViewModeChange = (mode) => {
    setViewMode(mode);
    localStorage.setItem("nordic_view_mode", mode);
  };

  // Determine current page from URL
  useEffect(() => {
    const path = location.pathname.replace("/", "") || "home";
    setCurrentPage(path);
  }, [location]);

  // Fetch initial data
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [topRes, settingsRes] = await Promise.all([
          axios.get(`${API}/stations/top?limit=30`),
          axios.get(`${API}/settings/${deviceId}`)
        ]);
        setStations(topRes.data);
        setUserSettings(settingsRes.data);
        setFavorites(settingsRes.data.favorites || []);
      } catch (e) {
        console.error("Error fetching data:", e);
      }
      setLoading(false);
    };
    fetchData();
  }, [deviceId]);

  const handleNavigate = (page) => {
    navigate(`/${page === "home" ? "" : page}`);
  };

  const handlePlay = (station) => {
    if (currentStation?.stationuuid === station.stationuuid) {
      setIsPlaying(!isPlaying);
    } else {
      setCurrentStation(station);
      setIsPlaying(true);
    }
  };

  const handleToggleFavorite = async (station) => {
    const isFav = favorites.some(f => f.station_id === station.stationuuid);
    
    if (isFav) {
      try {
        await axios.delete(`${API}/favorites/${deviceId}/${station.stationuuid}`);
        setFavorites(favorites.filter(f => f.station_id !== station.stationuuid));
      } catch (e) {
        console.error("Error removing favorite:", e);
      }
    } else {
      try {
        await axios.post(`${API}/favorites/${deviceId}`, {
          station_id: station.stationuuid,
          station_name: station.name,
          station_url: station.url_resolved || station.url,
          favicon: station.favicon
        });
        setFavorites([...favorites, {
          station_id: station.stationuuid,
          station_name: station.name,
          station_url: station.url_resolved || station.url,
          favicon: station.favicon
        }]);
      } catch (e) {
        console.error("Error adding favorite:", e);
      }
    }
  };

  const handleUpdateSettings = async (updates) => {
    try {
      await axios.put(`${API}/settings/${deviceId}`, updates);
      setUserSettings({ ...userSettings, ...updates });
    } catch (e) {
      console.error("Error updating settings:", e);
    }
  };

  const handleDemoAccess = async (code) => {
    const response = await axios.post(`${API}/demo-access`, {
      device_id: deviceId,
      access_code: code
    });
    const data = response.data;
    setUserSettings({ 
      ...userSettings, 
      is_premium: true, 
      premium_package: data.premium_package,
      is_admin: data.is_admin 
    });
    return data;
  };

  const handleShare = (station) => {
    setShareStation(station);
    setShowShare(true);
  };

  // TV Mode View
  if (viewMode === "tv") {
    return (
      <TvMode
        stations={stations}
        currentStation={currentStation}
        isPlaying={isPlaying}
        onPlay={handlePlay}
        onPlayPause={() => setIsPlaying(!isPlaying)}
        volume={volume}
        onVolumeChange={setVolume}
        favorites={favorites}
        onToggleFavorite={handleToggleFavorite}
        onExitTvMode={() => handleViewModeChange("standard")}
        userSettings={userSettings}
      />
    );
  }

  // Standard View
  return (
    <div className="app-container">
      <Sidebar currentPage={currentPage} onNavigate={handleNavigate} />
      
      {/* TV Mode Toggle Button */}
      <button 
        className="tv-mode-toggle"
        onClick={() => handleViewModeChange("tv")}
        data-testid="enter-tv-mode"
      >
        <Tv className="w-5 h-5" />
        <span>TV Mode</span>
      </button>
      
      <main className="main-content">
        <Routes>
          <Route 
            path="/" 
            element={
              <HomePage 
                stations={stations}
                loading={loading}
                onPlay={handlePlay}
                currentStation={currentStation}
                isPlaying={isPlaying}
                favorites={favorites}
                onToggleFavorite={handleToggleFavorite}
                userSettings={userSettings}
                onShare={handleShare}
              />
            } 
          />
          <Route 
            path="/browse" 
            element={
              <BrowsePage 
                onPlay={handlePlay}
                currentStation={currentStation}
                isPlaying={isPlaying}
                favorites={favorites}
                onToggleFavorite={handleToggleFavorite}
                onShare={handleShare}
              />
            } 
          />
          <Route 
            path="/favorites" 
            element={
              <FavoritesPage 
                favorites={favorites}
                onPlay={handlePlay}
                currentStation={currentStation}
                isPlaying={isPlaying}
                onToggleFavorite={handleToggleFavorite}
                onShare={handleShare}
              />
            } 
          />
          <Route 
            path="/premium" 
            element={<PremiumPage userSettings={userSettings} />} 
          />
          <Route 
            path="/success" 
            element={<SuccessPage />} 
          />
          <Route 
            path="/settings" 
            element={
              <SettingsPage 
                userSettings={userSettings}
                onUpdateSettings={handleUpdateSettings}
                onDemoAccess={handleDemoAccess}
              />
            } 
          />
        </Routes>
      </main>

      <AudioPlayer
        station={currentStation}
        isPlaying={isPlaying}
        onPlayPause={() => setIsPlaying(!isPlaying)}
        volume={volume}
        onVolumeChange={setVolume}
        onTranslate={() => setShowTranslation(true)}
      />

      <TranslationModal
        isOpen={showTranslation}
        onClose={() => setShowTranslation(false)}
        station={currentStation}
        userSettings={userSettings}
      />

      <ShareModal
        isOpen={showShare}
        onClose={() => setShowShare(false)}
        station={shareStation}
      />
    </div>
  );
};

function App() {
  return (
    <BrowserRouter>
      <AppContent />
    </BrowserRouter>
  );
}

export default App;
