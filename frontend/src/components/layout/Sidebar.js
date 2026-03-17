import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { 
  Sparkles, 
  LayoutDashboard, 
  Brain, 
  Bookmark, 
  Grid3X3, 
  Settings, 
  LogOut,
  Crown,
  ChevronRight,
  GitCompare,
  Plus,
  MessageCircle,
  HelpCircle,
  Shield,
  Bot
} from 'lucide-react';
import { cn } from '../../lib/utils';

const Sidebar = () => {
  const { user, logout, isPro, isAdmin } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Discover Deals' },
    { to: '/dashboard/insights', icon: Brain, label: 'AI Insights', pro: true },
    { to: '/dashboard/compare', icon: GitCompare, label: 'Compare Deals' },
    { to: '/dashboard/watchlist', icon: Bookmark, label: 'Watchlist' },
    { to: '/dashboard/categories', icon: Grid3X3, label: 'Categories' },
    { to: '/dashboard/submit-deal', icon: Plus, label: 'Submit Deal' },
    { to: '/dashboard/chatbot', icon: Bot, label: 'AI Assistant' },
    { to: '/dashboard/helpdesk', icon: HelpCircle, label: 'Helpdesk' },
    { to: '/dashboard/settings', icon: Settings, label: 'Settings' }
  ];

  // Add admin link if user is admin
  if (isAdmin) {
    navItems.push({ to: '/dashboard/admin', icon: Shield, label: 'Admin Panel', admin: true });
  }

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 bg-zinc-950 border-r border-zinc-800 flex flex-col z-40">
      {/* Logo */}
      <div className="p-6 border-b border-zinc-800">
        <NavLink to="/dashboard" className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
            <Sparkles className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-semibold text-lg">SaaS Deals</span>
            <Badge className="ml-2 bg-violet-500/10 text-violet-400 border-violet-500/30 text-[10px] px-1.5">
              AI
            </Badge>
          </div>
        </NavLink>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/dashboard'}
            className={({ isActive }) =>
              cn(
                'sidebar-item relative group',
                isActive && 'active'
              )
            }
            data-testid={`nav-${item.label.toLowerCase().replace(' ', '-')}`}
          >
            {({ isActive }) => (
              <>
                <div className="sidebar-active-indicator" />
                <item.icon className="w-5 h-5" />
                <span className="flex-1">{item.label}</span>
                {item.pro && !isPro && (
                  <Crown className="w-4 h-4 text-amber-400" />
                )}
                {item.admin && (
                  <Shield className="w-4 h-4 text-violet-400" />
                )}
                <ChevronRight className={cn(
                  'w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity',
                  isActive && 'opacity-100'
                )} />
              </>
            )}
          </NavLink>
        ))}
      </nav>

      {/* Upgrade Banner */}
      {!isPro && (
        <div className="p-4 border-t border-zinc-800">
          <div className="ai-insight-panel p-4">
            <div className="flex items-center gap-2 mb-2">
              <Crown className="w-4 h-4 text-amber-400" />
              <span className="text-sm font-medium">Upgrade to Pro</span>
            </div>
            <p className="text-xs text-muted-foreground mb-3">
              Unlock unlimited AI insights, comparisons & more.
            </p>
            <Button 
              size="sm" 
              className="w-full bg-violet-500 hover:bg-violet-600 text-sm h-8"
              onClick={() => navigate('/dashboard/pricing')}
              data-testid="upgrade-btn"
            >
              Upgrade Now
            </Button>
          </div>
        </div>
      )}

      {/* User Section */}
      <div className="p-4 border-t border-zinc-800">
        <div className="flex items-center gap-3 mb-3">
          <div className="w-9 h-9 rounded-full bg-zinc-800 flex items-center justify-center text-sm font-medium">
            {user?.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-medium truncate">{user?.name || 'User'}</div>
            <div className="text-xs text-muted-foreground truncate">{user?.email}</div>
          </div>
          {isPro && (
            <Badge className="bg-violet-500/10 text-violet-400 border-violet-500/30 text-[10px]">
              PRO
            </Badge>
          )}
        </div>
        <Button 
          variant="ghost" 
          size="sm" 
          className="w-full justify-start text-muted-foreground hover:text-foreground"
          onClick={handleLogout}
          data-testid="logout-btn"
        >
          <LogOut className="w-4 h-4 mr-2" />
          Sign Out
        </Button>
      </div>
    </aside>
  );
};

export default Sidebar;
