import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { 
  Bookmark, 
  BookmarkCheck, 
  ExternalLink, 
  TrendingUp,
  Clock,
  Sparkles
} from 'lucide-react';
import { formatPrice, formatDiscount, getRoiColor, getTimeRemaining } from '../../lib/utils';
import { cn } from '../../lib/utils';

const DealCard = ({ deal, isWatchlisted, onToggleWatchlist, showQuickInsights = true }) => {
  const navigate = useNavigate();
  const discount = formatDiscount(deal.original_price, deal.deal_price);
  const roiColor = getRoiColor(deal.roi_score);
  const timeRemaining = getTimeRemaining(deal.expires_at);

  return (
    <Card 
      className="deal-card group cursor-pointer"
      onClick={() => navigate(`/dashboard/deals/${deal.id}`)}
      data-testid={`deal-card-${deal.id}`}
    >
      {/* Image */}
      <div className="relative aspect-video bg-zinc-800 overflow-hidden">
        {deal.image_url ? (
          <img 
            src={deal.image_url} 
            alt={deal.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-4xl font-bold text-zinc-700">
            {deal.name.charAt(0)}
          </div>
        )}
        
        {/* Discount Badge */}
        <Badge className="absolute top-3 left-3 bg-emerald-500 text-white border-0">
          -{discount}%
        </Badge>

        {/* Lifetime Badge */}
        {deal.is_lifetime && (
          <Badge className="absolute top-3 right-3 bg-violet-500/90 text-white border-0">
            Lifetime
          </Badge>
        )}

        {/* Watchlist Button */}
        <Button
          variant="ghost"
          size="icon"
          className={cn(
            "absolute bottom-3 right-3 w-8 h-8 rounded-full transition-all",
            isWatchlisted 
              ? "bg-violet-500 text-white hover:bg-violet-600" 
              : "bg-zinc-900/80 text-white hover:bg-zinc-800"
          )}
          onClick={(e) => {
            e.stopPropagation();
            onToggleWatchlist?.(deal.id);
          }}
          data-testid={`watchlist-toggle-${deal.id}`}
        >
          {isWatchlisted ? (
            <BookmarkCheck className="w-4 h-4" />
          ) : (
            <Bookmark className="w-4 h-4" />
          )}
        </Button>
      </div>

      {/* Content */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-semibold text-lg line-clamp-1 group-hover:text-violet-400 transition-colors">
            {deal.name}
          </h3>
          <Badge variant="secondary" className="text-xs shrink-0">
            {deal.category}
          </Badge>
        </div>

        <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
          {deal.description}
        </p>

        {/* Price */}
        <div className="flex items-center gap-3 mb-4">
          <span className="text-2xl font-bold">{formatPrice(deal.deal_price)}</span>
          <span className="text-sm text-muted-foreground line-through">
            {formatPrice(deal.original_price)}
          </span>
        </div>

        {/* ROI Score */}
        {showQuickInsights && (
          <div className="flex items-center justify-between pt-4 border-t border-zinc-800">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-violet-400" />
              <span className="text-sm text-muted-foreground">ROI Score</span>
            </div>
            <Badge className={cn('roi-badge', roiColor)}>
              <TrendingUp className="w-3 h-3 mr-1" />
              {deal.roi_score}/100
            </Badge>
          </div>
        )}

        {/* Time Remaining */}
        {timeRemaining && timeRemaining !== 'Expired' && (
          <div className="flex items-center gap-2 mt-3 text-xs text-amber-400">
            <Clock className="w-3 h-3" />
            {timeRemaining}
          </div>
        )}
      </div>
    </Card>
  );
};

export default DealCard;
