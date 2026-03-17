import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Skeleton } from '../components/ui/skeleton';
import { 
  Brain, 
  Megaphone, 
  Search, 
  Palette, 
  Zap, 
  Code, 
  BarChart3, 
  MessageCircle, 
  DollarSign, 
  Shield,
  ChevronRight
} from 'lucide-react';
import { cn } from '../lib/utils';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const iconMap = {
  'brain': Brain,
  'megaphone': Megaphone,
  'search': Search,
  'palette': Palette,
  'zap': Zap,
  'code': Code,
  'bar-chart': BarChart3,
  'message-circle': MessageCircle,
  'dollar-sign': DollarSign,
  'shield': Shield
};

const Categories = () => {
  const navigate = useNavigate();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const response = await axios.get(`${API}/categories`);
      setCategories(response.data);
    } catch (error) {
      console.error('Failed to fetch categories');
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryClick = (categoryName) => {
    navigate(`/dashboard?category=${encodeURIComponent(categoryName)}`);
  };

  return (
    <div className="p-6 lg:p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Categories</h1>
        <p className="text-muted-foreground">
          Browse deals by category
        </p>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {[...Array(8)].map((_, i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {categories.map((category, index) => {
            const IconComponent = iconMap[category.icon] || Brain;
            
            return (
              <Card
                key={category.id}
                className={cn(
                  "p-6 cursor-pointer transition-all duration-300 hover:-translate-y-1",
                  "bg-zinc-900/50 border-zinc-800 hover:border-violet-500/30",
                  "stagger-item group"
                )}
                style={{ animationDelay: `${index * 0.05}s` }}
                onClick={() => handleCategoryClick(category.name)}
                data-testid={`category-${category.id}`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-12 h-12 rounded-xl bg-violet-500/10 flex items-center justify-center group-hover:bg-violet-500/20 transition-colors">
                    <IconComponent className="w-6 h-6 text-violet-400" />
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
                
                <h3 className="font-semibold text-lg mb-1 group-hover:text-violet-400 transition-colors">
                  {category.name}
                </h3>
                
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="text-xs">
                    {category.count} deals
                  </Badge>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Categories;
