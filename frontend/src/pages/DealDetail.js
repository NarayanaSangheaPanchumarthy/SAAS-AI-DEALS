import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Card } from '../components/ui/card';
import { Skeleton } from '../components/ui/skeleton';
import { 
  ArrowLeft, 
  Bookmark, 
  BookmarkCheck, 
  ExternalLink, 
  Brain,
  TrendingUp,
  Users,
  Target,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  RefreshCw,
  Crown,
  Loader2
} from 'lucide-react';
import { formatPrice, formatDiscount, getRoiColor, getTimeRemaining, cn } from '../lib/utils';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const DealDetail = () => {
  const { dealId } = useParams();
  const navigate = useNavigate();
  const { isPro } = useAuth();
  const [deal, setDeal] = useState(null);
  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [isWatchlisted, setIsWatchlisted] = useState(false);

  useEffect(() => {
    fetchDeal();
    checkWatchlist();
  }, [dealId]);

  const fetchDeal = async () => {
    try {
      const response = await axios.get(`${API}/deals/${dealId}`);
      setDeal(response.data);
    } catch (error) {
      toast.error('Failed to load deal');
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const checkWatchlist = async () => {
    try {
      const response = await axios.get(`${API}/watchlist`);
      const isInWatchlist = response.data.deals?.some(d => d.id === dealId);
      setIsWatchlisted(isInWatchlist);
    } catch (error) {
      // Not logged in or error
    }
  };

  const handleToggleWatchlist = async () => {
    try {
      if (isWatchlisted) {
        await axios.delete(`${API}/watchlist/${dealId}`);
        setIsWatchlisted(false);
        toast.success('Removed from watchlist');
      } else {
        await axios.post(`${API}/watchlist`, { deal_id: dealId });
        setIsWatchlisted(true);
        toast.success('Added to watchlist');
      }
    } catch (error) {
      toast.error('Failed to update watchlist');
    }
  };

  const handleReanalyze = async () => {
    if (!isPro) {
      toast.error('Pro subscription required');
      return;
    }
    
    setAnalyzing(true);
    try {
      const response = await axios.post(`${API}/deals/${dealId}/analyze`);
      await fetchDeal();
      toast.success('AI analysis updated');
    } catch (error) {
      toast.error('Failed to reanalyze');
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) {
    return (
      <div className="p-6 lg:p-8">
        <Skeleton className="h-8 w-32 mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <Skeleton className="aspect-video rounded-xl" />
            <Skeleton className="h-24 rounded-xl" />
          </div>
          <div className="space-y-6">
            <Skeleton className="h-64 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!deal) return null;

  const discount = formatDiscount(deal.original_price, deal.deal_price);
  const roiColor = getRoiColor(deal.roi_score);
  const timeRemaining = getTimeRemaining(deal.expires_at);

  return (
    <div className="p-6 lg:p-8">
      {/* Back Button */}
      <Button 
        variant="ghost" 
        className="mb-6 text-muted-foreground hover:text-foreground"
        onClick={() => navigate(-1)}
        data-testid="back-btn"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Deals
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Hero */}
          <Card className="overflow-hidden bg-zinc-900/50 border-zinc-800">
            <div className="relative aspect-video bg-zinc-800">
              {deal.image_url ? (
                <img 
                  src={deal.image_url} 
                  alt={deal.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-6xl font-bold text-zinc-700">
                  {deal.name.charAt(0)}
                </div>
              )}
              
              {deal.is_lifetime && (
                <Badge className="absolute top-4 left-4 bg-violet-500 text-white border-0 text-base px-3 py-1">
                  Lifetime Deal
                </Badge>
              )}
            </div>

            <div className="p-6">
              <div className="flex items-start justify-between gap-4 mb-4">
                <div>
                  <h1 className="text-3xl font-bold mb-2">{deal.name}</h1>
                  <Badge variant="secondary" className="text-sm">{deal.category}</Badge>
                </div>
                <Button
                  variant="outline"
                  className={cn(
                    "border-zinc-700",
                    isWatchlisted && "bg-violet-500/10 border-violet-500/30 text-violet-400"
                  )}
                  onClick={handleToggleWatchlist}
                  data-testid="watchlist-btn"
                >
                  {isWatchlisted ? (
                    <>
                      <BookmarkCheck className="w-4 h-4 mr-2" />
                      Watchlisted
                    </>
                  ) : (
                    <>
                      <Bookmark className="w-4 h-4 mr-2" />
                      Add to Watchlist
                    </>
                  )}
                </Button>
              </div>

              <p className="text-muted-foreground mb-6">{deal.description}</p>

              {/* Pricing */}
              <div className="flex items-center gap-4 mb-6">
                <span className="text-4xl font-bold">{formatPrice(deal.deal_price)}</span>
                <span className="text-xl text-muted-foreground line-through">
                  {formatPrice(deal.original_price)}
                </span>
                <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-base">
                  Save {discount}%
                </Badge>
              </div>

              {/* Time Remaining */}
              {timeRemaining && (
                <div className="flex items-center gap-2 text-amber-400 mb-6">
                  <Clock className="w-4 h-4" />
                  <span>{timeRemaining}</span>
                </div>
              )}

              {/* CTA */}
              <div className="flex gap-3">
                <Button 
                  size="lg" 
                  className="bg-white text-zinc-900 hover:bg-zinc-200"
                  onClick={() => window.open(deal.website_url, '_blank')}
                  data-testid="get-deal-btn"
                >
                  Get This Deal
                  <ExternalLink className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </div>
          </Card>

          {/* Features */}
          {deal.features && deal.features.length > 0 && (
            <Card className="p-6 bg-zinc-900/50 border-zinc-800">
              <h2 className="text-xl font-semibold mb-4">Key Features</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {deal.features.map((feature, index) => (
                  <div key={index} className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
                    <span>{feature}</span>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {/* Pros & Cons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <Card className="p-6 bg-emerald-950/20 border-emerald-500/20">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-emerald-400">
                <CheckCircle2 className="w-5 h-5" />
                Pros
              </h3>
              <ul className="space-y-2">
                {deal.ai_pros?.map((pro, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                    <span>{pro}</span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card className="p-6 bg-red-950/20 border-red-500/20">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2 text-red-400">
                <XCircle className="w-5 h-5" />
                Cons
              </h3>
              <ul className="space-y-2">
                {deal.ai_cons?.map((con, index) => (
                  <li key={index} className="flex items-start gap-2 text-sm">
                    <XCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
                    <span>{con}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>

        {/* Sidebar - AI Insights */}
        <div className="space-y-6">
          <Card className="ai-insight-panel">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <Brain className="w-5 h-5 text-violet-400" />
                <span className="font-semibold">AI Insights</span>
              </div>
              <Button 
                variant="ghost" 
                size="sm"
                onClick={handleReanalyze}
                disabled={analyzing}
                className="text-muted-foreground hover:text-foreground"
                data-testid="reanalyze-btn"
              >
                {analyzing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <RefreshCw className="w-4 h-4" />
                )}
              </Button>
            </div>

            {/* ROI Score */}
            <div className="mb-6">
              <div className="text-sm text-muted-foreground mb-2">ROI Score</div>
              <div className="flex items-center gap-3">
                <div className={cn(
                  "text-5xl font-bold",
                  roiColor === 'high' && "text-emerald-400",
                  roiColor === 'medium' && "text-amber-400",
                  roiColor === 'low' && "text-red-400"
                )}>
                  {deal.roi_score}
                </div>
                <div className="flex-1">
                  <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                    <div 
                      className={cn(
                        "h-full rounded-full transition-all duration-500",
                        roiColor === 'high' && "bg-emerald-400",
                        roiColor === 'medium' && "bg-amber-400",
                        roiColor === 'low' && "bg-red-400"
                      )}
                      style={{ width: `${deal.roi_score}%` }}
                    />
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {roiColor === 'high' ? 'Excellent Value' : roiColor === 'medium' ? 'Good Value' : 'Consider Alternatives'}
                  </div>
                </div>
              </div>
            </div>

            {/* Worth Buying */}
            <div className="mb-6 p-4 bg-zinc-900/50 rounded-lg">
              <div className="text-sm text-muted-foreground mb-2 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-violet-400" />
                Worth Buying?
              </div>
              <p className="text-foreground">{deal.ai_worth_buying || 'Analysis pending...'}</p>
            </div>

            {/* AI Summary */}
            {deal.ai_summary && (
              <div className="mb-6">
                <div className="text-sm text-muted-foreground mb-2">Summary</div>
                <p className="text-sm text-foreground">{deal.ai_summary}</p>
              </div>
            )}

            {/* Target Audience */}
            {deal.ai_target_audience && (
              <div className="mb-6">
                <div className="text-sm text-muted-foreground mb-2 flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Target Audience
                </div>
                <p className="text-sm text-foreground">{deal.ai_target_audience}</p>
              </div>
            )}

            {/* Best Use Cases */}
            {deal.ai_best_use_cases && deal.ai_best_use_cases.length > 0 && (
              <div>
                <div className="text-sm text-muted-foreground mb-2 flex items-center gap-2">
                  <Target className="w-4 h-4" />
                  Best Use Cases
                </div>
                <div className="flex flex-wrap gap-2">
                  {deal.ai_best_use_cases.map((useCase, index) => (
                    <Badge key={index} variant="secondary" className="text-xs">
                      {useCase}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </Card>

          {/* Pro Upgrade Banner */}
          {!isPro && (
            <Card className="p-6 bg-gradient-to-br from-violet-950/30 to-fuchsia-950/20 border-violet-500/20">
              <div className="flex items-center gap-2 mb-3">
                <Crown className="w-5 h-5 text-amber-400" />
                <span className="font-semibold">Upgrade to Pro</span>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Get unlimited AI insights, deal comparisons, and early alerts.
              </p>
              <Button 
                className="w-full bg-violet-500 hover:bg-violet-600"
                onClick={() => navigate('/dashboard/pricing')}
                data-testid="upgrade-from-detail-btn"
              >
                Upgrade Now
              </Button>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
};

export default DealDetail;
