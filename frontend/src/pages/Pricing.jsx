import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import { 
  ArrowLeft, Music, Zap, Check, Sparkles, Loader2
} from 'lucide-react';

const Pricing = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [packages, setPackages] = useState({});
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(null);

  useEffect(() => {
    fetchPackages();
  }, []);

  const fetchPackages = async () => {
    try {
      const response = await axios.get(`${API}/packages`);
      setPackages(response.data);
    } catch (error) {
      console.error('Fetch packages error:', error);
      toast.error('Failed to load packages');
    } finally {
      setLoading(false);
    }
  };

  const handlePurchase = async (packageId) => {
    setPurchasing(packageId);
    try {
      const response = await axios.post(
        `${API}/checkout`,
        {
          package_id: packageId,
          origin_url: window.location.origin
        },
        { withCredentials: true }
      );
      
      // Redirect to Stripe checkout
      window.location.href = response.data.url;
    } catch (error) {
      console.error('Checkout error:', error);
      toast.error(error.response?.data?.detail || 'Failed to start checkout');
      setPurchasing(null);
    }
  };

  const packageOrder = ['starter', 'popular', 'pro'];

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

      <main className="max-w-5xl mx-auto px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-secondary to-primary flex items-center justify-center mx-auto mb-6 shadow-glow-cyan">
            <Zap className="w-8 h-8 text-white" />
          </div>
          <h1 className="font-heading font-bold text-3xl sm:text-4xl mb-4">
            Get More Credits
          </h1>
          <p className="text-muted-foreground max-w-lg mx-auto">
            Each credit lets you identify a song, search lyrics, or generate AI sing-along. 
            Choose the pack that works for you!
          </p>
        </motion.div>

        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="w-10 h-10 animate-spin text-primary" />
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-6">
            {packageOrder.map((packageId, index) => {
              const pkg = packages[packageId];
              if (!pkg) return null;
              
              const isPopular = packageId === 'popular';
              
              return (
                <motion.div
                  key={packageId}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                >
                  <Card 
                    className={`package-card h-full flex flex-col ${isPopular ? 'popular border-secondary' : ''}`}
                  >
                    <div className="text-center mb-6">
                      <h3 className="font-heading font-semibold text-xl mb-2">{pkg.name}</h3>
                      <div className="flex items-baseline justify-center gap-1">
                        <span className="font-heading font-bold text-4xl">${pkg.amount}</span>
                      </div>
                      <p className="text-muted-foreground mt-2">
                        {pkg.credits} credits
                      </p>
                    </div>

                    <div className="space-y-3 mb-8 flex-1">
                      <div className="flex items-center gap-3">
                        <Check className="w-5 h-5 text-success shrink-0" />
                        <span className="text-sm">Identify songs by humming</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Check className="w-5 h-5 text-success shrink-0" />
                        <span className="text-sm">Search lyrics in any language</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Check className="w-5 h-5 text-success shrink-0" />
                        <span className="text-sm">AI sing-along with 9 voices</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <Check className="w-5 h-5 text-success shrink-0" />
                        <span className="text-sm">Save favorites & history</span>
                      </div>
                    </div>

                    <Button
                      data-testid={`buy-${packageId}-btn`}
                      onClick={() => handlePurchase(packageId)}
                      disabled={purchasing !== null}
                      className={`w-full rounded-full py-6 ${
                        isPopular 
                          ? 'bg-gradient-to-r from-secondary to-primary hover:opacity-90' 
                          : 'bg-white/10 hover:bg-white/20'
                      }`}
                    >
                      {purchasing === packageId ? (
                        <>
                          <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-5 h-5 mr-2" />
                          Buy Now
                        </>
                      )}
                    </Button>
                  </Card>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Current Credits */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mt-12 text-center"
        >
          <Card className="glass p-6 inline-block">
            <p className="text-muted-foreground mb-2">Your current balance</p>
            <div className="flex items-center justify-center gap-2">
              <Zap className="w-6 h-6 text-secondary" />
              <span className="font-heading font-bold text-3xl">{user?.credits || 0}</span>
              <span className="text-muted-foreground">credits</span>
            </div>
          </Card>
        </motion.div>
      </main>
    </div>
  );
};

export default Pricing;
