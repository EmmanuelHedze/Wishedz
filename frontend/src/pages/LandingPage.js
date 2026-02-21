import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Mic2, Music, Languages, Sparkles, ArrowRight, Play } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const LandingPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  const features = [
    {
      icon: <Mic2 className="w-8 h-8" />,
      title: "AI Voice Cloning",
      description: "Clone your voice or sing as your favorite artist with cutting-edge AI technology"
    },
    {
      icon: <Languages className="w-8 h-8" />,
      title: "Multi-Language Support",
      description: "Sing in any language with real-time translation and AI-powered pronunciation"
    },
    {
      icon: <Music className="w-8 h-8" />,
      title: "Massive Song Library",
      description: "Access thousands of songs across all genres with synchronized lyrics"
    },
    {
      icon: <Sparkles className="w-8 h-8" />,
      title: "Audio Customization",
      description: "Adjust pitch, speed, and harmonies to match your perfect performance"
    }
  ];

  return (
    <div className="min-h-screen overflow-hidden">
      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden">
        {/* Background Image with Overlay */}
        <div 
          className="absolute inset-0 z-0"
          style={{
            backgroundImage: 'url(https://images.unsplash.com/photo-1765410845144-91fa68bfc09b?crop=entropy&cs=srgb&fm=jpg&ixid=M3w4NjA1NjZ8MHwxfHNlYXJjaHwyfHxhYnN0cmFjdCUyMGF1ZGlvJTIwc291bmR3YXZlJTIwdmlzdWFsaXplciUyMGRhcmslMjBiYWNrZ3JvdW5kfGVufDB8fHx8MTc3MTY5OTMyNHww&ixlib=rb-4.1.0&q=85)',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div className="absolute inset-0 bg-gradient-to-b from-background via-background/95 to-background" />
        </div>

        {/* Content */}
        <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-12 text-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight leading-none mb-6">
              <span className="text-gradient">Sing Any Song</span>
              <br />
              <span className="text-foreground">In Any Voice</span>
            </h1>
            <p className="text-lg md:text-xl text-slate-300 mb-12 max-w-2xl mx-auto leading-relaxed">
              Transform your karaoke experience with AI-powered voice cloning, multi-language support, and perfect pitch control
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                data-testid="hero-get-started-btn"
                onClick={() => navigate(user ? '/dashboard' : '/auth')}
                className="group rounded-full px-8 py-6 text-lg font-semibold bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25 hover:scale-105 active:scale-95 inline-flex items-center justify-center gap-2"
              >
                Get Started Free
                <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
              </button>
              <button
                data-testid="hero-watch-demo-btn"
                className="rounded-full px-8 py-6 text-lg font-semibold bg-secondary hover:bg-secondary/80 text-white inline-flex items-center justify-center gap-2"
              >
                <Play className="w-5 h-5" />
                Watch Demo
              </button>
            </div>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="mt-24 grid grid-cols-3 gap-8 max-w-3xl mx-auto"
          >
            <div data-testid="stat-songs">
              <div className="text-4xl font-bold text-gradient">10K+</div>
              <div className="text-sm text-slate-400 mt-2">Songs Available</div>
            </div>
            <div data-testid="stat-languages">
              <div className="text-4xl font-bold text-gradient">50+</div>
              <div className="text-sm text-slate-400 mt-2">Languages</div>
            </div>
            <div data-testid="stat-users">
              <div className="text-4xl font-bold text-gradient">100K+</div>
              <div className="text-sm text-slate-400 mt-2">Happy Users</div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 md:py-32 px-6 md:px-12 relative">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-6">
              Everything You Need to
              <span className="text-gradient"> Perform Like a Pro</span>
            </h2>
            <p className="text-lg text-slate-300 max-w-2xl mx-auto">
              Powered by cutting-edge AI technology and backed by the world's best music APIs
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                viewport={{ once: true }}
                data-testid={`feature-card-${index}`}
                className="rounded-3xl border border-white/5 bg-slate-900/50 backdrop-blur-sm p-6 md:p-8 hover:border-violet-500/50 hover:-translate-y-1 group"
              >
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mb-6 group-hover:bg-primary/20 group-hover:scale-110 text-primary">
                  {feature.icon}
                </div>
                <h3 className="text-2xl font-semibold mb-3">{feature.title}</h3>
                <p className="text-base text-slate-400">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 md:py-32 px-6 md:px-12 relative">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="glass rounded-3xl p-12 md:p-16 neon-glow"
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-6">
              Ready to <span className="text-gradient">Take the Stage</span>?
            </h2>
            <p className="text-lg text-slate-300 mb-8">
              Join thousands of singers transforming their karaoke experience with AI
            </p>
            <button
              data-testid="cta-join-now-btn"
              onClick={() => navigate('/auth')}
              className="rounded-full px-8 py-6 text-lg font-semibold bg-primary hover:bg-primary/90 shadow-lg shadow-primary/25 hover:scale-105 active:scale-95 inline-flex items-center gap-2"
            >
              Join VoxStage Free
              <ArrowRight className="w-5 h-5" />
            </button>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/5 py-12 px-6 md:px-12">
        <div className="max-w-7xl mx-auto text-center text-slate-500">
          <p>&copy; 2026 VoxStage. The future of karaoke is here.</p>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
