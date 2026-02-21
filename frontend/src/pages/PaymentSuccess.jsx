import { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { API, useAuth } from '@/App';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { toast } from 'sonner';
import { 
  Music, CheckCircle2, XCircle, Loader2, Zap, ArrowRight
} from 'lucide-react';

const PaymentSuccess = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { user, refreshUser } = useAuth();
  const [status, setStatus] = useState('checking'); // checking, success, failed
  const [credits, setCredits] = useState(0);
  const hasPolled = useRef(false);

  useEffect(() => {
    const sessionId = searchParams.get('session_id');
    if (sessionId && !hasPolled.current) {
      hasPolled.current = true;
      pollPaymentStatus(sessionId);
    }
  }, [searchParams]);

  const pollPaymentStatus = async (sessionId, attempts = 0) => {
    const maxAttempts = 10;
    const pollInterval = 2000;

    if (attempts >= maxAttempts) {
      setStatus('failed');
      toast.error('Payment verification timed out');
      return;
    }

    try {
      const response = await axios.get(
        `${API}/checkout/status/${sessionId}`,
        { withCredentials: true }
      );

      if (response.data.payment_status === 'paid') {
        setStatus('success');
        setCredits(response.data.credits);
        await refreshUser();
        toast.success('Payment successful! Credits added.');
        return;
      } else if (response.data.status === 'expired') {
        setStatus('failed');
        toast.error('Payment session expired');
        return;
      }

      // Continue polling
      setTimeout(() => pollPaymentStatus(sessionId, attempts + 1), pollInterval);
    } catch (error) {
      console.error('Payment status error:', error);
      setTimeout(() => pollPaymentStatus(sessionId, attempts + 1), pollInterval);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-6">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full"
      >
        <Card className="glass p-12 text-center">
          {status === 'checking' && (
            <>
              <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-6">
                <Loader2 className="w-10 h-10 text-primary animate-spin" />
              </div>
              <h1 className="font-heading font-bold text-2xl mb-4">
                Verifying Payment...
              </h1>
              <p className="text-muted-foreground">
                Please wait while we confirm your payment.
              </p>
            </>
          )}

          {status === 'success' && (
            <>
              <div className="w-20 h-20 rounded-full bg-success/20 flex items-center justify-center mx-auto mb-6">
                <CheckCircle2 className="w-10 h-10 text-success" />
              </div>
              <h1 className="font-heading font-bold text-2xl mb-4">
                Payment Successful!
              </h1>
              <p className="text-muted-foreground mb-6">
                Your credits have been added to your account.
              </p>

              <div className="bg-surface rounded-xl p-6 mb-8">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Zap className="w-6 h-6 text-secondary" />
                  <span className="font-heading font-bold text-3xl">{credits}</span>
                </div>
                <p className="text-sm text-muted-foreground">Total credits available</p>
              </div>

              <Button
                data-testid="continue-btn"
                onClick={() => navigate('/dashboard')}
                className="w-full bg-gradient-to-r from-primary to-accent hover:opacity-90 rounded-full py-6"
              >
                Continue to Dashboard
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </>
          )}

          {status === 'failed' && (
            <>
              <div className="w-20 h-20 rounded-full bg-destructive/20 flex items-center justify-center mx-auto mb-6">
                <XCircle className="w-10 h-10 text-destructive" />
              </div>
              <h1 className="font-heading font-bold text-2xl mb-4">
                Payment Failed
              </h1>
              <p className="text-muted-foreground mb-8">
                We couldn't verify your payment. Please try again or contact support.
              </p>

              <div className="flex gap-4">
                <Button
                  data-testid="try-again-btn"
                  onClick={() => navigate('/pricing')}
                  className="flex-1 bg-gradient-to-r from-primary to-accent hover:opacity-90 rounded-full"
                >
                  Try Again
                </Button>
                <Button
                  data-testid="go-dashboard-btn"
                  onClick={() => navigate('/dashboard')}
                  variant="outline"
                  className="flex-1 border-white/20 hover:bg-white/5 rounded-full"
                >
                  Dashboard
                </Button>
              </div>
            </>
          )}
        </Card>

        {/* Logo */}
        <div className="flex items-center justify-center gap-2 mt-8 text-muted-foreground">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center">
            <Music className="w-4 h-4 text-white" />
          </div>
          <span className="font-heading font-semibold">HumLyrics</span>
        </div>
      </motion.div>
    </div>
  );
};

export default PaymentSuccess;
