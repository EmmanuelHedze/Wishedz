import { useAuth } from '@/App';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarImage, AvatarFallback } from '@/components/ui/avatar';
import { 
  Mic, Search, Heart, History, CreditCard, LogOut, 
  Music, Sparkles, TrendingUp, Zap
} from 'lucide-react';

const Dashboard = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const quickActions = [
    {
      icon: <Mic className="w-8 h-8" />,
      title: "Hum a Song",
      description: "Identify songs by humming or describing the melody",
      path: "/hum",
      color: "from-primary to-accent",
      testId: "hum-song-card"
    },
    {
      icon: <Search className="w-8 h-8" />,
      title: "Search Lyrics",
      description: "Find lyrics by song name, artist, or lyrics snippet",
      path: "/search",
      color: "from-secondary to-primary",
      testId: "search-lyrics-card"
    },
    {
      icon: <Heart className="w-8 h-8" />,
      title: "Favorites",
      description: "View your saved songs and lyrics",
      path: "/favorites",
      color: "from-accent to-secondary",
      testId: "favorites-card"
    },
    {
      icon: <History className="w-8 h-8" />,
      title: "History",
      description: "See your recent searches and identifications",
      path: "/history",
      color: "from-primary to-secondary",
      testId: "history-card"
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className="sticky top-0 z-50 bg-background/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
              <Music className="w-5 h-5 text-white" />
            </div>
            <span className="font-heading font-bold text-xl">HumLyrics</span>
          </div>
          
          <div className="flex items-center gap-4">
            {/* Credits Badge */}
            <div 
              data-testid="credits-badge"
              className="flex items-center gap-2 bg-gradient-to-r from-primary/20 to-accent/20 border border-primary/30 rounded-full px-4 py-2 cursor-pointer hover:border-primary/50 transition-colors"
              onClick={() => navigate('/pricing')}
            >
              <Zap className="w-4 h-4 text-secondary" />
              <span className="font-semibold">{user?.credits || 0}</span>
              <span className="text-muted-foreground text-sm">credits</span>
            </div>

            {/* User Menu */}
            <div className="flex items-center gap-3">
              <Avatar className="w-10 h-10 border-2 border-primary/30">
                <AvatarImage src={user?.picture} />
                <AvatarFallback className="bg-surface text-white">
                  {user?.name?.charAt(0) || 'U'}
                </AvatarFallback>
              </Avatar>
              <Button
                data-testid="logout-btn"
                variant="ghost"
                size="icon"
                onClick={logout}
                className="text-muted-foreground hover:text-white"
              >
                <LogOut className="w-5 h-5" />
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        {/* Welcome Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-12"
        >
          <h1 className="font-heading font-bold text-3xl sm:text-4xl mb-2">
            Welcome back, {user?.name?.split(' ')[0] || 'Music Lover'}!
          </h1>
          <p className="text-muted-foreground">
            What song is stuck in your head today?
          </p>
        </motion.div>

        {/* Quick Actions Grid */}
        <div className="grid md:grid-cols-2 gap-6 mb-12">
          {quickActions.map((action, index) => (
            <motion.div
              key={action.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card
                data-testid={action.testId}
                className="glass p-8 cursor-pointer hover:border-primary/50 transition-all duration-300 group"
                onClick={() => navigate(action.path)}
              >
                <div className="flex items-start gap-6">
                  <div className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${action.color} flex items-center justify-center text-white shrink-0 group-hover:scale-110 transition-transform`}>
                    {action.icon}
                  </div>
                  <div>
                    <h3 className="font-heading font-semibold text-xl mb-2">{action.title}</h3>
                    <p className="text-muted-foreground">{action.description}</p>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Stats & CTA Section */}
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Credits Card */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
          >
            <Card className="glass p-8 h-full">
              <div className="flex items-center gap-4 mb-6">
                <div className="w-12 h-12 rounded-xl bg-secondary/20 flex items-center justify-center">
                  <CreditCard className="w-6 h-6 text-secondary" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Available Credits</p>
                  <p className="font-heading font-bold text-3xl">{user?.credits || 0}</p>
                </div>
              </div>
              <Button
                data-testid="buy-credits-btn"
                onClick={() => navigate('/pricing')}
                className="w-full bg-gradient-to-r from-primary to-accent hover:opacity-90 rounded-full"
              >
                <Sparkles className="w-4 h-4 mr-2" />
                Get More Credits
              </Button>
            </Card>
          </motion.div>

          {/* How it Works */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="lg:col-span-2"
          >
            <Card className="glass p-8 h-full">
              <h3 className="font-heading font-semibold text-xl mb-6 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                How It Works
              </h3>
              <div className="grid sm:grid-cols-3 gap-6">
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-3">
                    <span className="font-heading font-bold text-primary">1</span>
                  </div>
                  <p className="text-sm">Hum your tune or search for a song</p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-secondary/20 flex items-center justify-center mx-auto mb-3">
                    <span className="font-heading font-bold text-secondary">2</span>
                  </div>
                  <p className="text-sm">AI identifies the song and gets lyrics</p>
                </div>
                <div className="text-center">
                  <div className="w-12 h-12 rounded-full bg-accent/20 flex items-center justify-center mx-auto mb-3">
                    <span className="font-heading font-bold text-accent">3</span>
                  </div>
                  <p className="text-sm">Sing along with AI voice in any language</p>
                </div>
              </div>
            </Card>
          </motion.div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;
