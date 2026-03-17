import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Textarea } from '../components/ui/textarea';
import { Badge } from '../components/ui/badge';
import { Switch } from '../components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { 
  Plus, 
  Send, 
  Loader2, 
  ArrowLeft,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../lib/utils';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const SubmitDeal = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [submissions, setSubmissions] = useState([]);
  const [loadingSubmissions, setLoadingSubmissions] = useState(true);
  const [showForm, setShowForm] = useState(false);
  
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    original_price: '',
    deal_price: '',
    category: '',
    is_lifetime: false,
    website_url: '',
    features: '',
    image_url: ''
  });

  const categories = [
    'AI', 'SEO', 'Marketing', 'Design', 'Productivity', 
    'Development', 'Analytics', 'Communication', 'Finance', 'Security'
  ];

  useEffect(() => {
    fetchSubmissions();
  }, []);

  const fetchSubmissions = async () => {
    try {
      const response = await axios.get(`${API}/deals/submissions/my`);
      setSubmissions(response.data.submissions || []);
    } catch (error) {
      console.error('Failed to fetch submissions');
    } finally {
      setLoadingSubmissions(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.name || !formData.description || !formData.original_price || 
        !formData.deal_price || !formData.category || !formData.website_url) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);
    
    try {
      const submitData = {
        name: formData.name,
        description: formData.description,
        original_price: parseFloat(formData.original_price),
        deal_price: parseFloat(formData.deal_price),
        category: formData.category,
        is_lifetime: formData.is_lifetime,
        website_url: formData.website_url,
        features: formData.features.split('\n').filter(f => f.trim()),
        image_url: formData.image_url || null
      };

      await axios.post(`${API}/deals/submit`, submitData);
      toast.success('Deal submitted for review!');
      
      setFormData({
        name: '',
        description: '',
        original_price: '',
        deal_price: '',
        category: '',
        is_lifetime: false,
        website_url: '',
        features: '',
        image_url: ''
      });
      
      setShowForm(false);
      fetchSubmissions();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to submit deal');
    } finally {
      setLoading(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'pending':
        return (
          <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
            <Clock className="w-3 h-3 mr-1" />
            Pending Review
          </Badge>
        );
      case 'approved':
        return (
          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Approved
          </Badge>
        );
      case 'rejected':
        return (
          <Badge className="bg-red-500/20 text-red-400 border-red-500/30">
            <XCircle className="w-3 h-3 mr-1" />
            Rejected
          </Badge>
        );
      default:
        return null;
    }
  };

  return (
    <div className="p-6 lg:p-8">
      <Button 
        variant="ghost" 
        className="mb-6 text-muted-foreground hover:text-foreground"
        onClick={() => navigate('/dashboard')}
        data-testid="back-from-submit"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Dashboard
      </Button>

      <div className="max-w-4xl">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Submit a Deal</h1>
            <p className="text-muted-foreground">
              Found a great SaaS deal? Share it with the community!
            </p>
          </div>
          {!showForm && (
            <Button 
              onClick={() => setShowForm(true)}
              className="bg-violet-500 hover:bg-violet-600"
              data-testid="new-submission-btn"
            >
              <Plus className="w-4 h-4 mr-2" />
              Submit New Deal
            </Button>
          )}
        </div>

        {/* Submission Form */}
        {showForm && (
          <Card className="p-6 bg-zinc-900/50 border-zinc-800 mb-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="name">Deal Name *</Label>
                  <Input
                    id="name"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    placeholder="e.g., Notion AI Pro"
                    className="input-field"
                    required
                    data-testid="deal-name-input"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category">Category *</Label>
                  <Select 
                    value={formData.category} 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
                  >
                    <SelectTrigger className="input-field" data-testid="deal-category-select">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(cat => (
                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">Description *</Label>
                <Textarea
                  id="description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  placeholder="Describe the product and what makes this deal special..."
                  className="input-field min-h-[100px]"
                  required
                  data-testid="deal-description-input"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="original_price">Original Price ($) *</Label>
                  <Input
                    id="original_price"
                    name="original_price"
                    type="number"
                    step="0.01"
                    value={formData.original_price}
                    onChange={handleChange}
                    placeholder="99.00"
                    className="input-field"
                    required
                    data-testid="deal-original-price-input"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="deal_price">Deal Price ($) *</Label>
                  <Input
                    id="deal_price"
                    name="deal_price"
                    type="number"
                    step="0.01"
                    value={formData.deal_price}
                    onChange={handleChange}
                    placeholder="49.00"
                    className="input-field"
                    required
                    data-testid="deal-price-input"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Deal Type</Label>
                  <div className="flex items-center gap-3 h-10">
                    <Switch
                      checked={formData.is_lifetime}
                      onCheckedChange={(checked) => setFormData(prev => ({ ...prev, is_lifetime: checked }))}
                      data-testid="deal-lifetime-switch"
                    />
                    <span className="text-sm">Lifetime Deal</span>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="website_url">Website URL *</Label>
                <Input
                  id="website_url"
                  name="website_url"
                  type="url"
                  value={formData.website_url}
                  onChange={handleChange}
                  placeholder="https://example.com"
                  className="input-field"
                  required
                  data-testid="deal-url-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="features">Features (one per line)</Label>
                <Textarea
                  id="features"
                  name="features"
                  value={formData.features}
                  onChange={handleChange}
                  placeholder="Feature 1&#10;Feature 2&#10;Feature 3"
                  className="input-field min-h-[80px]"
                  data-testid="deal-features-input"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="image_url">Image URL (optional)</Label>
                <Input
                  id="image_url"
                  name="image_url"
                  type="url"
                  value={formData.image_url}
                  onChange={handleChange}
                  placeholder="https://example.com/image.jpg"
                  className="input-field"
                  data-testid="deal-image-input"
                />
              </div>

              <div className="flex gap-3">
                <Button
                  type="submit"
                  disabled={loading}
                  className="bg-violet-500 hover:bg-violet-600"
                  data-testid="submit-deal-btn"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Submitting...
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 mr-2" />
                      Submit for Review
                    </>
                  )}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  className="border-zinc-700"
                  onClick={() => setShowForm(false)}
                >
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* My Submissions */}
        <div>
          <h2 className="text-xl font-semibold mb-4">My Submissions</h2>
          
          {loadingSubmissions ? (
            <div className="space-y-4">
              {[1, 2].map(i => (
                <Card key={i} className="p-4 bg-zinc-900/50 border-zinc-800 animate-pulse">
                  <div className="h-6 bg-zinc-800 rounded w-1/3 mb-2"></div>
                  <div className="h-4 bg-zinc-800 rounded w-2/3"></div>
                </Card>
              ))}
            </div>
          ) : submissions.length === 0 ? (
            <Card className="p-8 text-center bg-zinc-900/50 border-zinc-800">
              <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No submissions yet</h3>
              <p className="text-muted-foreground mb-4">
                Share your first deal discovery with the community!
              </p>
              {!showForm && (
                <Button 
                  onClick={() => setShowForm(true)}
                  className="bg-violet-500 hover:bg-violet-600"
                >
                  <Plus className="w-4 h-4 mr-2" />
                  Submit a Deal
                </Button>
              )}
            </Card>
          ) : (
            <div className="space-y-4">
              {submissions.map(sub => (
                <Card 
                  key={sub.id} 
                  className="p-4 bg-zinc-900/50 border-zinc-800"
                  data-testid={`submission-${sub.id}`}
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold">{sub.name}</h3>
                        {getStatusBadge(sub.status)}
                      </div>
                      <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                        {sub.description}
                      </p>
                      <div className="flex items-center gap-4 text-sm">
                        <span className="text-emerald-400 font-medium">${sub.deal_price}</span>
                        <span className="text-muted-foreground line-through">${sub.original_price}</span>
                        <Badge variant="secondary">{sub.category}</Badge>
                        {sub.is_lifetime && (
                          <Badge className="bg-violet-500/20 text-violet-400 border-violet-500/30">
                            Lifetime
                          </Badge>
                        )}
                      </div>
                      {sub.status === 'rejected' && sub.rejection_reason && (
                        <div className="mt-3 p-3 bg-red-950/30 rounded-lg border border-red-500/20">
                          <p className="text-sm text-red-400">
                            <strong>Rejection reason:</strong> {sub.rejection_reason}
                          </p>
                        </div>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      {new Date(sub.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SubmitDeal;
