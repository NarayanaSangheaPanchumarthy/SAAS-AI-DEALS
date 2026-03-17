import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Switch } from '../components/ui/switch';
import { Badge } from '../components/ui/badge';
import { Checkbox } from '../components/ui/checkbox';
import { 
  User, 
  Bell, 
  Palette, 
  Crown,
  Save,
  Loader2
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../lib/utils';

const Settings = () => {
  const { user, isPro, updatePreferences } = useAuth();
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState({
    notifications_enabled: true,
    interests: user?.interests || []
  });

  const categories = [
    'AI', 'SEO', 'Marketing', 'Design', 'Productivity', 
    'Development', 'Analytics', 'Communication', 'Finance', 'Security'
  ];

  const handleInterestToggle = (category) => {
    setSettings(prev => ({
      ...prev,
      interests: prev.interests.includes(category)
        ? prev.interests.filter(c => c !== category)
        : [...prev.interests, category]
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updatePreferences({
        interests: settings.interests,
        notifications_enabled: settings.notifications_enabled
      });
      toast.success('Settings saved successfully');
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="p-6 lg:p-8 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Settings</h1>
        <p className="text-muted-foreground">
          Manage your account and preferences
        </p>
      </div>

      <div className="space-y-6">
        {/* Profile Section */}
        <Card className="p-6 bg-zinc-900/50 border-zinc-800">
          <div className="flex items-center gap-3 mb-6">
            <User className="w-5 h-5 text-violet-400" />
            <h2 className="text-lg font-semibold">Profile</h2>
          </div>

          <div className="flex items-center gap-6 mb-6">
            <div className="w-16 h-16 rounded-full bg-violet-500/20 flex items-center justify-center text-2xl font-bold text-violet-400">
              {user?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div>
              <div className="text-xl font-semibold">{user?.name}</div>
              <div className="text-muted-foreground">{user?.email}</div>
              {isPro && (
                <Badge className="mt-2 bg-violet-500/20 text-violet-400 border-violet-500/30">
                  <Crown className="w-3 h-3 mr-1" />
                  Pro Member
                </Badge>
              )}
            </div>
          </div>
        </Card>

        {/* Interests Section */}
        <Card className="p-6 bg-zinc-900/50 border-zinc-800">
          <div className="flex items-center gap-3 mb-4">
            <Palette className="w-5 h-5 text-violet-400" />
            <h2 className="text-lg font-semibold">Interests</h2>
          </div>
          <p className="text-sm text-muted-foreground mb-6">
            Select categories you're interested in to get personalized deal recommendations.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {categories.map(category => (
              <div
                key={category}
                className={cn(
                  "flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all",
                  settings.interests.includes(category)
                    ? "border-violet-500 bg-violet-500/10"
                    : "border-zinc-800 hover:border-zinc-700"
                )}
                onClick={() => handleInterestToggle(category)}
                data-testid={`interest-${category.toLowerCase()}`}
              >
                <Checkbox 
                  checked={settings.interests.includes(category)}
                  className="pointer-events-none"
                />
                <span className="text-sm">{category}</span>
              </div>
            ))}
          </div>
        </Card>

        {/* Notifications Section */}
        <Card className="p-6 bg-zinc-900/50 border-zinc-800">
          <div className="flex items-center gap-3 mb-4">
            <Bell className="w-5 h-5 text-violet-400" />
            <h2 className="text-lg font-semibold">Notifications</h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-medium">Email Notifications</div>
                <div className="text-sm text-muted-foreground">
                  Receive alerts about new deals and price drops
                </div>
              </div>
              <Switch
                checked={settings.notifications_enabled}
                onCheckedChange={(checked) => 
                  setSettings(prev => ({ ...prev, notifications_enabled: checked }))
                }
                data-testid="notifications-switch"
              />
            </div>
          </div>
        </Card>

        {/* Save Button */}
        <Button 
          onClick={handleSave}
          disabled={saving}
          className="bg-violet-500 hover:bg-violet-600"
          data-testid="save-settings-btn"
        >
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Saving...
            </>
          ) : (
            <>
              <Save className="w-4 h-4 mr-2" />
              Save Changes
            </>
          )}
        </Button>
      </div>
    </div>
  );
};

export default Settings;
