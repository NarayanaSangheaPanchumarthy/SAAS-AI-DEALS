import React, { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Card } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { CheckCircle2, Loader2, PartyPopper } from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const PaymentSuccess = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { refreshUser } = useAuth();
  const [status, setStatus] = React.useState('verifying');

  useEffect(() => {
    const sessionId = searchParams.get('session_id');
    if (sessionId) {
      pollPaymentStatus(sessionId);
    } else {
      setStatus('error');
    }
  }, [searchParams]);

  const pollPaymentStatus = async (sessionId, attempts = 0) => {
    if (attempts >= 10) {
      setStatus('error');
      toast.error('Payment verification timed out');
      return;
    }

    try {
      const response = await axios.get(`${API}/payments/status/${sessionId}`);
      
      if (response.data.payment_status === 'paid') {
        await refreshUser();
        setStatus('success');
        toast.success('Welcome to Pro!');
        return;
      }
      
      // Continue polling
      setTimeout(() => pollPaymentStatus(sessionId, attempts + 1), 2000);
    } catch (error) {
      setStatus('error');
      toast.error('Error verifying payment');
    }
  };

  if (status === 'verifying') {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <Card className="max-w-md w-full p-8 text-center bg-zinc-900/50 border-zinc-800">
          <Loader2 className="w-12 h-12 animate-spin text-violet-400 mx-auto mb-6" />
          <h1 className="text-2xl font-bold mb-2">Verifying Payment...</h1>
          <p className="text-muted-foreground">
            Please wait while we confirm your payment.
          </p>
        </Card>
      </div>
    );
  }

  if (status === 'error') {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <Card className="max-w-md w-full p-8 text-center bg-zinc-900/50 border-zinc-800">
          <h1 className="text-2xl font-bold mb-2">Payment Verification Issue</h1>
          <p className="text-muted-foreground mb-6">
            There was an issue verifying your payment. If you were charged, please contact support.
          </p>
          <Button 
            onClick={() => navigate('/dashboard')}
            className="bg-violet-500 hover:bg-violet-600"
          >
            Go to Dashboard
          </Button>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <Card className="max-w-md w-full p-8 text-center bg-gradient-to-br from-violet-950/30 to-zinc-950/50 border-violet-500/20">
        <div className="w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center mx-auto mb-6">
          <CheckCircle2 className="w-10 h-10 text-emerald-400" />
        </div>
        
        <div className="flex items-center justify-center gap-2 mb-2">
          <PartyPopper className="w-6 h-6 text-amber-400" />
          <h1 className="text-2xl font-bold">Welcome to Pro!</h1>
          <PartyPopper className="w-6 h-6 text-amber-400" />
        </div>
        
        <p className="text-muted-foreground mb-6">
          Your payment was successful. You now have access to all premium features including 
          unlimited AI insights, deal comparisons, and early alerts.
        </p>

        <div className="space-y-3">
          <Button 
            className="w-full bg-violet-500 hover:bg-violet-600"
            onClick={() => navigate('/dashboard')}
            data-testid="go-to-dashboard-btn"
          >
            Start Exploring
          </Button>
          <Button 
            variant="outline"
            className="w-full border-zinc-700"
            onClick={() => navigate('/dashboard/insights')}
          >
            View AI Insights
          </Button>
        </div>
      </Card>
    </div>
  );
};

export default PaymentSuccess;
