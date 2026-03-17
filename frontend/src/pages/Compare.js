import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';
import { Skeleton } from '../components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from '../components/ui/select';
import { 
  GitCompare, 
  Plus, 
  X, 
  Brain, 
  Trophy,
  CheckCircle2,
  Crown,
  Loader2,
  Sparkles
} from 'lucide-react';
import { formatPrice, cn } from '../lib/utils';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Compare = () => {
  const navigate = useNavigate();
  const { isPro } = useAuth();
  const [deals, setDeals] = useState([]);
  const [selectedDeals, setSelectedDeals] = useState([]);
  const [comparison, setComparison] = useState(null);
  const [loading, setLoading] = useState(true);
  const [comparing, setComparing] = useState(false);

  useEffect(() => {
    fetchDeals();
  }, []);

  const fetchDeals = async () => {
    try {
      const response = await axios.get(`${API}/deals`);
      setDeals(response.data);
    } catch (error) {
      toast.error('Failed to load deals');
    } finally {
      setLoading(false);
    }
  };

  const handleSelectDeal = (dealId) => {
    if (selectedDeals.includes(dealId)) {
      setSelectedDeals(prev => prev.filter(id => id !== dealId));
    } else {
      if (selectedDeals.length >= 4) {
        toast.error('Maximum 4 deals can be compared');
        return;
      }
      setSelectedDeals(prev => [...prev, dealId]);
    }
    setComparison(null);
  };

  const handleCompare = async () => {
    if (selectedDeals.length < 2) {
      toast.error('Select at least 2 deals to compare');
      return;
    }

    setComparing(true);
    try {
      const response = await axios.post(`${API}/deals/compare`, {
        deal_ids: selectedDeals
      });
      setComparison(response.data);
    } catch (error) {
      toast.error('Failed to compare deals');
    } finally {
      setComparing(false);
    }
  };

  const selectedDealObjects = deals.filter(d => selectedDeals.includes(d.id));

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-3xl font-bold">Compare Deals</h1>
          <Badge className="bg-violet-500/10 text-violet-400 border-violet-500/30">
            <Brain className="w-3 h-3 mr-1" />
            AI Powered
          </Badge>
        </div>
        <p className="text-muted-foreground">
          Compare up to 4 SaaS deals side by side with AI-generated insights
        </p>
      </div>

      {/* Deal Selection */}
      <Card className="p-6 bg-zinc-900/50 border-zinc-800 mb-8">
        <h2 className="text-lg font-semibold mb-4">Select Deals to Compare</h2>
        
        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {[...Array(8)].map((_, i) => (
              <Skeleton key={i} className="h-24 rounded-lg" />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 mb-6">
              {deals.slice(0, 12).map(deal => (
                <div
                  key={deal.id}
                  className={cn(
                    "p-4 rounded-lg border cursor-pointer transition-all",
                    selectedDeals.includes(deal.id)
                      ? "border-violet-500 bg-violet-500/10"
                      : "border-zinc-800 hover:border-zinc-700"
                  )}
                  onClick={() => handleSelectDeal(deal.id)}
                  data-testid={`compare-deal-${deal.id}`}
                >
                  <div className="flex items-start gap-3">
                    <Checkbox 
                      checked={selectedDeals.includes(deal.id)}
                      className="mt-1"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-sm truncate">{deal.name}</div>
                      <div className="text-xs text-muted-foreground">{formatPrice(deal.deal_price)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Selected Count */}
            <div className="flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                {selectedDeals.length} of 4 selected
              </div>
              <Button
                onClick={handleCompare}
                disabled={selectedDeals.length < 2 || comparing}
                className="bg-violet-500 hover:bg-violet-600"
                data-testid="compare-btn"
              >
                {comparing ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Analyzing...
                  </>
                ) : (
                  <>
                    <GitCompare className="w-4 h-4 mr-2" />
                    Compare with AI
                  </>
                )}
              </Button>
            </div>
          </>
        )}
      </Card>

      {/* Comparison Results */}
      {comparison && (
        <div className="space-y-8 animate-in slide-in-from-bottom-4">
          {/* Winner */}
          {comparison.comparison?.winner && (
            <Card className="p-6 bg-gradient-to-br from-amber-950/30 to-zinc-950/50 border-amber-500/20">
              <div className="flex items-center gap-3 mb-4">
                <Trophy className="w-6 h-6 text-amber-400" />
                <h2 className="text-xl font-semibold">AI Recommendation</h2>
              </div>
              <div className="flex items-center gap-3 mb-2">
                <span className="text-2xl font-bold text-amber-400">{comparison.comparison.winner}</span>
                <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
                  Best Choice
                </Badge>
              </div>
              <p className="text-muted-foreground">{comparison.comparison.winner_reason}</p>
            </Card>
          )}

          {/* Comparison Table */}
          <Card className="overflow-hidden bg-zinc-900/50 border-zinc-800">
            <div className="p-6 border-b border-zinc-800">
              <h2 className="text-xl font-semibold">Side-by-Side Comparison</h2>
            </div>
            
            <div className="overflow-x-auto">
              <table className="w-full comparison-table">
                <thead>
                  <tr className="border-b border-zinc-800">
                    <th className="p-4 text-left font-medium text-muted-foreground">Feature</th>
                    {comparison.deals.map(deal => (
                      <th key={deal.id} className="p-4 text-left font-semibold">
                        <div className="flex items-center gap-2">
                          {deal.name}
                          {comparison.comparison?.winner === deal.name && (
                            <Trophy className="w-4 h-4 text-amber-400" />
                          )}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-zinc-800">
                    <td className="p-4 font-medium">Deal Price</td>
                    {comparison.deals.map(deal => (
                      <td key={deal.id} className="p-4 text-lg font-semibold text-emerald-400">
                        {formatPrice(deal.deal_price)}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-b border-zinc-800">
                    <td className="p-4 font-medium">Original Price</td>
                    {comparison.deals.map(deal => (
                      <td key={deal.id} className="p-4 text-muted-foreground line-through">
                        {formatPrice(deal.original_price)}
                      </td>
                    ))}
                  </tr>
                  <tr className="border-b border-zinc-800">
                    <td className="p-4 font-medium">Deal Type</td>
                    {comparison.deals.map(deal => (
                      <td key={deal.id} className="p-4">
                        <Badge variant={deal.is_lifetime ? "default" : "secondary"}>
                          {deal.is_lifetime ? "Lifetime" : "Subscription"}
                        </Badge>
                      </td>
                    ))}
                  </tr>
                  <tr className="border-b border-zinc-800">
                    <td className="p-4 font-medium">ROI Score</td>
                    {comparison.deals.map(deal => (
                      <td key={deal.id} className="p-4">
                        <Badge className={cn(
                          "roi-badge",
                          deal.roi_score >= 80 ? "high" : deal.roi_score >= 60 ? "medium" : "low"
                        )}>
                          {deal.roi_score}/100
                        </Badge>
                      </td>
                    ))}
                  </tr>
                  <tr className="border-b border-zinc-800">
                    <td className="p-4 font-medium">Category</td>
                    {comparison.deals.map(deal => (
                      <td key={deal.id} className="p-4">
                        <Badge variant="secondary">{deal.category}</Badge>
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium align-top">Key Features</td>
                    {comparison.deals.map(deal => (
                      <td key={deal.id} className="p-4">
                        <ul className="space-y-1">
                          {deal.features?.slice(0, 4).map((feature, i) => (
                            <li key={i} className="flex items-start gap-2 text-sm">
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 flex-shrink-0" />
                              {feature}
                            </li>
                          ))}
                        </ul>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>

          {/* AI Recommendations */}
          {comparison.comparison?.recommendations && (
            <Card className="p-6 ai-insight-panel">
              <div className="flex items-center gap-2 mb-4">
                <Sparkles className="w-5 h-5 text-violet-400" />
                <h2 className="text-lg font-semibold">AI Recommendations</h2>
              </div>
              <ul className="space-y-3">
                {comparison.comparison.recommendations.map((rec, index) => (
                  <li key={index} className="flex items-start gap-3">
                    <CheckCircle2 className="w-5 h-5 text-violet-400 mt-0.5 flex-shrink-0" />
                    <span>{rec}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>
      )}

      {/* Pro Upgrade */}
      {!isPro && (
        <Card className="p-6 mt-8 bg-gradient-to-br from-violet-950/30 to-fuchsia-950/20 border-violet-500/20">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <Crown className="w-5 h-5 text-amber-400" />
                <span className="font-semibold">Upgrade to Pro</span>
              </div>
              <p className="text-sm text-muted-foreground mb-4">
                Get unlimited comparisons and deeper AI analysis with Pro.
              </p>
              <Button 
                className="bg-violet-500 hover:bg-violet-600"
                onClick={() => navigate('/dashboard/pricing')}
                data-testid="upgrade-compare-btn"
              >
                Upgrade Now
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
};

export default Compare;
