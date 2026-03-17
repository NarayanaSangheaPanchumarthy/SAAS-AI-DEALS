import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { 
  Crown, 
  CheckCircle2, 
  Sparkles,
  Loader2,
  ArrowLeft
} from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Pricing = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isPro, refreshUser } = useAuth();
  const [loading, setLoading] = useState(null);
  const [pollingStatus, setPollingStatus] = useState(false);

  // Check if returning from Stripe
  React.useEffect(() => {
    const sessionId = searchParams.get('session_id');
    if (sessionId) {
      pollPaymentStatus(sessionId);
    }
  }, [searchParams]);

  const pollPaymentStatus = async (sessionId, attempts = 0) => {
    if (attempts >= 10) {
      toast.error('Payment verification timed out. Please contact support.');
      return;
    }

    setPollingStatus(true);

    try {
      const response = await axios.get(`${API}/payments/status/${sessionId}`);
      
      if (response.data.payment_status === 'paid') {
        await refreshUser();
        toast.success('Payment successful! You are now a Pro member.');
        navigate('/dashboard', { replace: true });
        return;
      }
      
      // Continue polling
      setTimeout(() => pollPaymentStatus(sessionId, attempts + 1), 2000);
    } catch (error) {
      toast.error('Error verifying payment');
    } finally {
      if (attempts >= 9) setPollingStatus(false);
    }
  };

  const handleSubscribe = async (plan) => {
    setLoading(plan);
    
    try {
      const response = await axios.post(`${API}/payments/checkout`, {
        plan,
        origin_url: window.location.origin
      });
      
      // Redirect to Stripe Checkout
      window.location.href = response.data.url;
    } catch (error) {
      const message = error.response?.data?.detail || 'Failed to create checkout session';
      toast.error(message);
      setLoading(null);
    }
  };

  if (pollingStatus) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-violet-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Verifying Payment...</h2>
          <p className="text-muted-foreground">Please wait while we confirm your payment.</p>
        </div>
      </div>
    );
  }

  if (isPro) {
    return (
      <div className="p-6 lg:p-8">
        <Button 
          variant="ghost" 
          className="mb-6 text-muted-foreground hover:text-foreground"
          onClick={() => navigate('/dashboard')}
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Dashboard
        </Button>

        <Card className="max-w-lg mx-auto p-8 text-center bg-gradient-to-br from-violet-950/30 to-zinc-950/50 border-violet-500/20">
          <div className="w-16 h-16 rounded-full bg-violet-500/20 flex items-center justify-center mx-auto mb-6">
            <Crown className="w-8 h-8 text-amber-400" />
          </div>
          <h1 className="text-2xl font-bold mb-2">You're a Pro!</h1>
          <p className="text-muted-foreground mb-6">
            You have access to all premium features including unlimited AI insights, 
            deal comparisons, and early alerts.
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

  const plans = [
    {
      id: 'pro_monthly',
      name: 'Pro Monthly',
      price: 10,
      period: 'month',
      features: [
        'Unlimited AI insights',
        'Deal comparison tool',
        'Unlimited watchlist',
        'Early deal alerts',
        'Priority support',
        'No ads'
      ]
    },
    {
      id: 'pro_yearly',
      name: 'Pro Yearly',
      price: 99,
      period: 'year',
      originalPrice: 120,
      features: [
        'Everything in Monthly',
        '2 months free',
        'Exclusive yearly deals',
        'Priority feature requests'
      ],
      popular: true
    }
  ];

  return (
    <div className="p-6 lg:p-8">
      <Button 
        variant="ghost" 
        className="mb-6 text-muted-foreground hover:text-foreground"
        onClick={() => navigate('/dashboard')}
        data-testid="back-from-pricing"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Dashboard
      </Button>

      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12">
          <Badge className="mb-4 bg-violet-500/10 text-violet-400 border-violet-500/30 px-4 py-1.5">
            <Sparkles className="w-3 h-3 mr-2" />
            Upgrade Your Experience
          </Badge>
          <h1 className="text-4xl font-bold mb-4">Unlock Pro Features</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Get unlimited AI-powered insights, compare deals, and never miss an opportunity.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {plans.map(plan => (
            <Card 
              key={plan.id}
              className={`p-8 relative ${
                plan.popular 
                  ? 'bg-gradient-to-br from-violet-950/30 to-zinc-950/50 border-violet-500/30' 
                  : 'bg-zinc-900/50 border-zinc-800'
              }`}
            >
              {plan.popular && (
                <Badge className="absolute -top-3 left-1/2 -translate-x-1/2 bg-violet-500 text-white border-0">
                  Best Value
                </Badge>
              )}

              <div className="mb-6">
                <h3 className="text-xl font-semibold mb-2">{plan.name}</h3>
                <div className="flex items-baseline gap-2">
                  <span className="text-4xl font-bold">${plan.price}</span>
                  <span className="text-muted-foreground">/{plan.period}</span>
                </div>
                {plan.originalPrice && (
                  <div className="text-sm text-emerald-400 mt-1">
                    Save ${plan.originalPrice - plan.price}/year
                  </div>
                )}
              </div>

              <ul className="space-y-3 mb-8">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <Button 
                className={`w-full h-12 ${
                  plan.popular 
                    ? 'bg-violet-500 hover:bg-violet-600' 
                    : 'bg-white text-zinc-900 hover:bg-zinc-200'
                }`}
                onClick={() => handleSubscribe(plan.id)}
                disabled={loading !== null}
                data-testid={`subscribe-${plan.id}`}
              >
                {loading === plan.id ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Processing...
                  </>
                ) : (
                  <>
                    <Crown className="w-4 h-4 mr-2" />
                    Subscribe Now
                  </>
                )}
              </Button>
            </Card>
          ))}
        </div>

        <div className="mt-8 text-center text-sm text-muted-foreground">
          <p>Secure payment powered by Stripe. Cancel anytime.</p>
        </div>
      </div>
    </div>
  );
};

export default Pricing;
