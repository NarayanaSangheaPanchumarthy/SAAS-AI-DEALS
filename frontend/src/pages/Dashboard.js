import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import DealCard from '../components/deals/DealCard';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '../components/ui/select';
import { Slider } from '../components/ui/slider';
import { Switch } from '../components/ui/switch';
import { Label } from '../components/ui/label';
import { Skeleton } from '../components/ui/skeleton';
import { 
  Search, 
  SlidersHorizontal, 
  Sparkles, 
  TrendingUp,
  X,
  RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Dashboard = () => {
  const { isPro } = useAuth();
  const [deals, setDeals] = useState([]);
  const [recommendedDeals, setRecommendedDeals] = useState([]);
  const [watchlist, setWatchlist] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  
  const [filters, setFilters] = useState({
    category: '',
    is_lifetime: null,
    min_price: 0,
    max_price: 1000,
    min_roi: 0,
    sort_by: 'popularity'
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [dealsRes, watchlistRes, recommendedRes] = await Promise.all([
        axios.get(`${API}/deals`),
        axios.get(`${API}/watchlist`).catch(() => ({ data: { deals: [] } })),
        axios.get(`${API}/deals/recommended`).catch(() => ({ data: { deals: [] } }))
      ]);
      
      setDeals(dealsRes.data);
      setWatchlist(new Set(watchlistRes.data.deals?.map(d => d.id) || []));
      setRecommendedDeals(recommendedRes.data.deals || []);
    } catch (error) {
      console.error('Failed to fetch data:', error);
      toast.error('Failed to load deals');
    } finally {
      setLoading(false);
    }
  };

  const fetchFilteredDeals = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.category) params.append('category', filters.category);
      if (filters.is_lifetime !== null) params.append('is_lifetime', filters.is_lifetime);
      if (filters.min_price > 0) params.append('min_price', filters.min_price);
      if (filters.max_price < 1000) params.append('max_price', filters.max_price);
      if (filters.min_roi > 0) params.append('min_roi', filters.min_roi);
      params.append('sort_by', filters.sort_by);

      const response = await axios.get(`${API}/deals?${params.toString()}`);
      setDeals(response.data);
    } catch (error) {
      toast.error('Failed to filter deals');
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
      const message = error.response?.data?.detail || 'Failed to update watchlist';
      toast.error(message);
    }
  };

  const filteredDeals = deals.filter(deal => 
    searchQuery === '' || 
    deal.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    deal.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const categories = ['AI', 'SEO', 'Marketing', 'Design', 'Productivity', 'Development', 'Analytics', 'Communication'];

  return (
    <div className="p-6 lg:p-8">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Discover Deals</h1>
        <p className="text-muted-foreground">
          AI-powered insights to help you find the best SaaS deals
        </p>
      </div>

      {/* Recommended Section */}
      {recommendedDeals.length > 0 && (
        <section className="mb-10">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-5 h-5 text-violet-400" />
            <h2 className="text-xl font-semibold">Recommended for You</h2>
            <Badge className="bg-violet-500/10 text-violet-400 border-violet-500/30 ml-2">
              AI Picks
            </Badge>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {recommendedDeals.slice(0, 4).map(deal => (
              <DealCard
                key={deal.id}
                deal={deal}
                isWatchlisted={watchlist.has(deal.id)}
                onToggleWatchlist={handleToggleWatchlist}
              />
            ))}
          </div>
        </section>
      )}

      {/* Search and Filters */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search deals..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 input-field"
            data-testid="search-input"
          />
        </div>
        
        <div className="flex gap-2">
          <Select 
            value={filters.sort_by} 
            onValueChange={(value) => {
              setFilters(prev => ({ ...prev, sort_by: value }));
              fetchFilteredDeals();
            }}
          >
            <SelectTrigger className="w-[180px] bg-zinc-900/50 border-zinc-800" data-testid="sort-select">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="popularity">Most Popular</SelectItem>
              <SelectItem value="roi">Highest ROI</SelectItem>
              <SelectItem value="price_low">Price: Low to High</SelectItem>
              <SelectItem value="price_high">Price: High to Low</SelectItem>
              <SelectItem value="newest">Newest First</SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            className="border-zinc-800 hover:bg-zinc-800"
            onClick={() => setShowFilters(!showFilters)}
            data-testid="toggle-filters-btn"
          >
            <SlidersHorizontal className="w-4 h-4 mr-2" />
            Filters
          </Button>

          <Button
            variant="ghost"
            size="icon"
            onClick={fetchData}
            className="text-muted-foreground hover:text-foreground"
            data-testid="refresh-btn"
          >
            <RefreshCw className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="glass-card rounded-xl p-6 mb-6 animate-in slide-in-from-top-2">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Filters</h3>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => {
                setFilters({
                  category: '',
                  is_lifetime: null,
                  min_price: 0,
                  max_price: 1000,
                  min_roi: 0,
                  sort_by: 'popularity'
                });
                fetchData();
              }}
              data-testid="clear-filters-btn"
            >
              Clear All
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Category */}
            <div>
              <Label className="mb-2 block">Category</Label>
              <Select 
                value={filters.category} 
                onValueChange={(value) => setFilters(prev => ({ ...prev, category: value }))}
              >
                <SelectTrigger className="bg-zinc-900/50 border-zinc-800" data-testid="category-select">
                  <SelectValue placeholder="All Categories" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="">All Categories</SelectItem>
                  {categories.map(cat => (
                    <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Lifetime Deals */}
            <div>
              <Label className="mb-2 block">Deal Type</Label>
              <div className="flex items-center gap-2 h-10">
                <Switch
                  checked={filters.is_lifetime === true}
                  onCheckedChange={(checked) => 
                    setFilters(prev => ({ ...prev, is_lifetime: checked ? true : null }))
                  }
                  data-testid="lifetime-switch"
                />
                <span className="text-sm">Lifetime deals only</span>
              </div>
            </div>

            {/* Min ROI */}
            <div>
              <Label className="mb-2 block">Min ROI Score: {filters.min_roi}</Label>
              <Slider
                value={[filters.min_roi]}
                onValueChange={([value]) => setFilters(prev => ({ ...prev, min_roi: value }))}
                max={100}
                step={5}
                className="mt-3"
                data-testid="roi-slider"
              />
            </div>

            {/* Price Range */}
            <div>
              <Label className="mb-2 block">Max Price: ${filters.max_price}</Label>
              <Slider
                value={[filters.max_price]}
                onValueChange={([value]) => setFilters(prev => ({ ...prev, max_price: value }))}
                max={1000}
                step={50}
                className="mt-3"
                data-testid="price-slider"
              />
            </div>
          </div>

          <Button 
            className="mt-6 bg-violet-500 hover:bg-violet-600"
            onClick={fetchFilteredDeals}
            data-testid="apply-filters-btn"
          >
            Apply Filters
          </Button>
        </div>
      )}

      {/* Active Filters */}
      {(filters.category || filters.is_lifetime || filters.min_roi > 0 || filters.max_price < 1000) && (
        <div className="flex flex-wrap gap-2 mb-6">
          {filters.category && (
            <Badge variant="secondary" className="gap-1">
              {filters.category}
              <X 
                className="w-3 h-3 cursor-pointer" 
                onClick={() => {
                  setFilters(prev => ({ ...prev, category: '' }));
                  fetchFilteredDeals();
                }}
              />
            </Badge>
          )}
          {filters.is_lifetime && (
            <Badge variant="secondary" className="gap-1">
              Lifetime Only
              <X 
                className="w-3 h-3 cursor-pointer" 
                onClick={() => {
                  setFilters(prev => ({ ...prev, is_lifetime: null }));
                  fetchFilteredDeals();
                }}
              />
            </Badge>
          )}
          {filters.min_roi > 0 && (
            <Badge variant="secondary" className="gap-1">
              ROI ≥ {filters.min_roi}
              <X 
                className="w-3 h-3 cursor-pointer" 
                onClick={() => {
                  setFilters(prev => ({ ...prev, min_roi: 0 }));
                  fetchFilteredDeals();
                }}
              />
            </Badge>
          )}
        </div>
      )}

      {/* All Deals */}
      <section>
        <div className="flex items-center gap-2 mb-4">
          <TrendingUp className="w-5 h-5 text-emerald-400" />
          <h2 className="text-xl font-semibold">All Deals</h2>
          <span className="text-muted-foreground">({filteredDeals.length})</span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="deal-card">
                <Skeleton className="aspect-video" />
                <div className="p-4 space-y-3">
                  <Skeleton className="h-6 w-3/4" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-8 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredDeals.length === 0 ? (
          <div className="text-center py-12">
            <div className="w-16 h-16 rounded-full bg-zinc-800 flex items-center justify-center mx-auto mb-4">
              <Search className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-medium mb-2">No deals found</h3>
            <p className="text-muted-foreground">Try adjusting your filters or search query</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredDeals.map((deal, index) => (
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
    </div>
  );
};

export default Dashboard;
