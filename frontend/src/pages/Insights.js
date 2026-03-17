import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import DealCard from '../components/deals/DealCard';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Skeleton } from '../components/ui/skeleton';
import { 
  Brain, 
  Sparkles, 
  TrendingUp, 
  Target,
  Crown
} from 'lucide-react';
import { Button } from '../components/ui/button';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Insights = () => {
  const navigate = useNavigate();
  const { isPro, user } = useAuth();
  const [recommendedDeals, setRecommendedDeals] = useState([]);
  const [watchlist, setWatchlist] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [isPersonalized, setIsPersonalized] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [recommendedRes, watchlistRes] = await Promise.all([
        axios.get(`${API}/deals/recommended`),
        axios.get(`${API}/watchlist`).catch(() => ({ data: { deals: [] } }))
      ]);
      
      setRecommendedDeals(recommendedRes.data.deals || []);
      setIsPersonalized(recommendedRes.data.personalized || false);
      setWatchlist(new Set(watchlistRes.data.deals?.map(d => d.id) || []));
    } catch (error) {
      toast.error('Failed to load insights');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleWatchlist = async (dealId) => {
    try {
      if (watchlist.has(dealId)) {
        await axios.delete(`${API}/watchlist/${dealId}`);
        setWatchlist(prev => {
          const next = new Set(prev);
          next.delete(dealId);
          return next;
        });
        toast.success('Removed from watchlist');
      } else {
        await axios.post(`${API}/watchlist`, { deal_id: dealId });
        setWatchlist(prev => new Set([...prev, dealId]));
        toast.success('Added to watchlist');
      }
    } catch (error) {
      toast.error('Failed to update watchlist');
    }
  };

  // Calculate stats
  const avgRoi = recommendedDeals.length > 0 
    ? Math.round(recommendedDeals.reduce((sum, d) => sum + d.roi_score, 0) / recommendedDeals.length)
    : 0;
  const lifetimeDeals = recommendedDeals.filter(d => d.is_lifetime).length;
  const totalSavings = recommendedDeals.reduce((sum, d) => sum + (d.original_price - d.deal_price), 0);

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-3xl font-bold">AI Insights</h1>
          <Badge className="bg-violet-500/10 text-violet-400 border-violet-500/30">
            <Brain className="w-3 h-3 mr-1" />
            Powered by GPT-5.2
          </Badge>
        </div>
        <p className="text-muted-foreground">
          {isPersonalized 
            ? 'Personalized recommendations based on your interests' 
            : 'Top deals selected by our AI'}
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="p-6 bg-gradient-to-br from-violet-950/30 to-zinc-950/50 border-violet-500/20">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-violet-500/20 flex items-center justify-center">
              <TrendingUp className="w-5 h-5 text-violet-400" />
            </div>
            <div>
              <div className="text-2xl font-bold">{avgRoi}/100</div>
              <div className="text-sm text-muted-foreground">Avg ROI Score</div>
            </div>
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-emerald-950/30 to-zinc-950/50 border-emerald-500/20">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-emerald-400" />
            </div>
            <div>
              <div className="text-2xl font-bold">{lifetimeDeals}</div>
              <div className="text-sm text-muted-foreground">Lifetime Deals</div>
            </div>
          </div>
        </Card>

        <Card className="p-6 bg-gradient-to-br from-amber-950/30 to-zinc-950/50 border-amber-500/20">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
              <Target className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="text-2xl font-bold">${Math.round(totalSavings)}</div>
              <div className="text-sm text-muted-foreground">Potential Savings</div>
            </div>
          </div>
        </Card>
      </div>

      {/* Personalization Notice */}
      {!isPersonalized && (
        <Card className="p-4 mb-8 bg-zinc-900/50 border-zinc-800">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Target className="w-5 h-5 text-violet-400" />
              <div>
                <div className="font-medium">Get Personalized Recommendations</div>
                <div className="text-sm text-muted-foreground">
                  Set your interests in Settings to get AI picks tailored to you
                </div>
              </div>
            </div>
            <Button 
              variant="outline" 
              className="border-zinc-700"
              onClick={() => navigate('/dashboard/settings')}
              data-testid="set-interests-btn"
            >
              Set Interests
            </Button>
          </div>
        </Card>
      )}

      {/* Recommended Deals */}
      <section>
        <div className="flex items-center gap-2 mb-6">
          <Sparkles className="w-5 h-5 text-violet-400" />
          <h2 className="text-xl font-semibold">
            {isPersonalized ? 'Deals For You' : 'Top AI Picks'}
          </h2>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="deal-card">
                <Skeleton className="aspect-video" />
                <div className="p-4 space-y-3">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : recommendedDeals.length === 0 ? (
          <Card className="p-12 text-center bg-zinc-900/50 border-zinc-800">
            <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center mx-auto mb-4">
              <Brain className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-2">No recommendations yet</h3>
            <p className="text-muted-foreground">
              Our AI is analyzing deals. Check back soon!
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {recommendedDeals.map((deal, index) => (
              <div key={deal.id} className="stagger-item" style={{ animationDelay: `${index * 0.05}s` }}>
                <DealCard
                  deal={deal}
                  isWatchlisted={watchlist.has(deal.id)}
                  onToggleWatchlist={handleToggleWatchlist}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Pro Upgrade */}
      {!isPro && (
        <Card className="p-6 mt-8 bg-gradient-to-br from-violet-950/30 to-fuchsia-950/20 border-violet-500/20">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Crown className="w-5 h-5 text-amber-400" />
                <span className="font-semibold">Unlock More Insights</span>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Pro members get unlimited AI analysis, deal comparisons, and early alerts.
              </p>
              <Button 
                className="bg-violet-500 hover:bg-violet-600"
                onClick={() => navigate('/dashboard/pricing')}
                data-testid="upgrade-insights-btn"
              >
                Upgrade to Pro
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};

export default Insights;
