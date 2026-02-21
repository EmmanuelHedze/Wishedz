import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '@/App';
import { Button } from '@/components/ui/button';
import { Mic, Music, Volume2, Globe, Sparkles, ChevronRight, Code } from 'lucide-react';

const Landing = () => {
  const { login, user, devMode, useMockData } = useAuth();
  const navigate = useNavigate();

  const features = [
    {
      icon: <Mic className="w-8 h-8" />,
      title: "Hum to Identify",
      description: "Just hum, whistle, or sing - our AI will recognize your song instantly"
    },
    {
      icon: <Music className="w-8 h-8" />,
      title: "Complete Lyrics",
      description: "Get full lyrics for any song in any language you prefer"
    },
    {
      icon: <Volume2 className="w-8 h-8" />,
      title: "AI Sing-Along",
      description: "Choose from 9 AI voices to sing along with your favorite songs"
    },
    {
      icon: <Globe className="w-8 h-8" />,
      title: "Multi-Language",
      description: "Support for lyrics in 50+ languages with instant translation"
    }
  ];

  return (
    <div className="min-h-screen bg-background overflow-hidden">
      {/* Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Music className="w-5 h-5 text-white" />
            </div>
            <span className="font-heading font-bold text-xl">HumLyrics</span>
          </div>
          
          {user ? (
            <Button 
              data-testid="go-to-dashboard-btn"
              onClick={() => window.location.href = '/dashboard'}
              className="bg-primary hover:bg-primary/90 rounded-full px-6"
            >
              Go to Dashboard
            </Button>
          ) : (
            <Button 
              data-testid="get-started-btn"
              onClick={login}
              className="bg-primary hover:bg-primary/90 rounded-full px-6"
            >
              Get Started
            </Button>
          )}
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center pt-20">
        {/* Background Glow */}
        <div className="absolute inset-0 hero-glow" />
        
        <div className="relative z-10 text-center px-6 max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-2 text-sm text-muted-foreground mb-8">
              <Sparkles className="w-4 h-4 text-secondary" />
              Powered by Advanced AI
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="font-heading font-bold text-4xl sm:text-5xl lg:text-7xl mb-6 leading-tight"
          >
            <span className="gradient-text">Hum Your Tune,</span>
            <br />
            <span className="text-white">Find Your Song</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.2 }}
            className="text-lg text-muted-foreground mb-10 max-w-2xl mx-auto"
          >
            Identify songs by humming, get lyrics in any language, and sing along with AI voices. 
            Your personal music companion powered by cutting-edge AI.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center"
          >
            <Button
              data-testid="start-humming-btn"
              onClick={devMode ? () => navigate('/hum') : login}
              size="lg"
              className="bg-gradient-to-r from-primary to-accent hover:opacity-90 rounded-full px-8 py-6 text-lg font-semibold glow-primary"
            >
              Start Humming
              <ChevronRight className="w-5 h-5 ml-2" />
            </Button>
            <Button
              data-testid="search-lyrics-btn"
              onClick={devMode ? () => navigate('/search') : login}
              variant="outline"
              size="lg"
              className="border-white/20 hover:bg-white/5 rounded-full px-8 py-6 text-lg"
            >
              Search Lyrics
            </Button>
          </motion.div>

          {/* Dev Mode Banner */}
          {devMode && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="mt-8"
            >
              <div className="inline-flex items-center gap-2 bg-success/20 border border-success/30 rounded-full px-4 py-2 text-sm text-success">
                <Code className="w-4 h-4" />
                {useMockData ? 'Mock Data Mode - Instant Results, No API Costs' : 'Dev Mode Active - No login required'}
              </div>
            </motion.div>
          )}

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.5 }}
            className="flex justify-center gap-12 mt-16"
          >
            <div className="text-center">
              <div className="font-heading font-bold text-3xl text-secondary">50+</div>
              <div className="text-sm text-muted-foreground">Languages</div>
            </div>
            <div className="text-center">
              <div className="font-heading font-bold text-3xl text-primary">9</div>
              <div className="text-sm text-muted-foreground">AI Voices</div>
            </div>
            <div className="text-center">
              <div className="font-heading font-bold text-3xl text-accent">Millions</div>
              <div className="text-sm text-muted-foreground">Songs</div>
            </div>
          </motion.div>
        </div>

        {/* Floating Hum Button Preview */}
        <motion.div
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          className="absolute bottom-20 left-1/2 -translate-x-1/2 hidden lg:block"
        >
          <div className="relative">
            <div className="absolute inset-0 animate-ripple rounded-full border-2 border-primary/30" />
            <div className="absolute inset-0 animate-ripple rounded-full border-2 border-primary/30" style={{ animationDelay: '0.5s' }} />
            <div className="w-24 h-24 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-glow-lg">
              <Mic className="w-10 h-10 text-white" />
            </div>
          </div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="font-heading font-bold text-3xl sm:text-4xl mb-4">
              Everything You Need
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Discover, learn, and sing along with your favorite songs using our powerful AI tools
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="glass rounded-2xl p-8 hover:border-primary/50 transition-all duration-300"
              >
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary/20 to-accent/20 flex items-center justify-center mb-6 text-primary">
                  {feature.icon}
                </div>
                <h3 className="font-heading font-semibold text-xl mb-3">{feature.title}</h3>
                <p className="text-muted-foreground text-sm">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 px-6">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          className="max-w-4xl mx-auto glass rounded-3xl p-12 text-center relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-accent/10" />
          <div className="relative z-10">
            <h2 className="font-heading font-bold text-3xl sm:text-4xl mb-4">
              Ready to Find Your Song?
            </h2>
            <p className="text-muted-foreground mb-8 max-w-lg mx-auto">
              Start with 5 free credits. Identify songs, get lyrics, and enjoy AI sing-along.
            </p>
            <Button
              data-testid="start-free-btn"
              onClick={login}
              size="lg"
              className="bg-gradient-to-r from-primary to-accent hover:opacity-90 rounded-full px-10 py-6 text-lg font-semibold"
            >
              Start Free
              <Sparkles className="w-5 h-5 ml-2" />
            </Button>
          </div>
        </motion.div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8 px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Music className="w-4 h-4 text-white" />
            </div>
            <span className="font-heading font-semibold">HumLyrics</span>
          </div>
          <p className="text-sm text-muted-foreground">
            2026 HumLyrics. Powered by AI.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
