import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Textarea } from '../components/ui/textarea';
import { Badge } from '../components/ui/badge';
import { Label } from '../components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { 
  HelpCircle, 
  Plus, 
  Send, 
  Loader2, 
  ArrowLeft,
  Clock,
  CheckCircle2,
  MessageCircle,
  AlertCircle
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../lib/utils';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Helpdesk = () => {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  
  const [formData, setFormData] = useState({
    subject: '',
    message: '',
    category: 'general'
  });

  const categories = [
    { id: 'general', label: 'General Question' },
    { id: 'technical', label: 'Technical Issue' },
    { id: 'billing', label: 'Billing & Payments' },
    { id: 'feature', label: 'Feature Request' },
    { id: 'bug', label: 'Bug Report' }
  ];

  useEffect(() => {
    fetchTickets();
  }, []);

  const fetchTickets = async () => {
    try {
      const response = await axios.get(`${API}/helpdesk/tickets/my`);
      setTickets(response.data.tickets || []);
    } catch (error) {
      console.error('Failed to fetch tickets');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.subject.trim() || !formData.message.trim()) {
      toast.error('Please fill in all fields');
      return;
    }

    setSubmitting(true);
    
    try {
      await axios.post(`${API}/helpdesk/ticket`, formData);
      toast.success('Support ticket created!');
      
      setFormData({ subject: '', message: '', category: 'general' });
      setShowForm(false);
      fetchTickets();
    } catch (error) {
      toast.error('Failed to create ticket');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'open':
        return (
          <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
            <Clock className="w-3 h-3 mr-1" />
            Open
          </Badge>
        );
      case 'in_progress':
        return (
          <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">
            <MessageCircle className="w-3 h-3 mr-1" />
            In Progress
          </Badge>
        );
      case 'resolved':
        return (
          <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Resolved
          </Badge>
        );
      case 'closed':
        return (
          <Badge variant="secondary">
            Closed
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
        onClick={() => selectedTicket ? setSelectedTicket(null) : navigate('/dashboard')}
        data-testid="back-from-helpdesk"
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        {selectedTicket ? 'Back to Tickets' : 'Back to Dashboard'}
      </Button>

      {/* Ticket Detail View */}
      {selectedTicket ? (
        <div className="max-w-4xl">
          <Card className="p-6 bg-zinc-900/50 border-zinc-800">
            <div className="flex items-start justify-between mb-6">
              <div>
                <h1 className="text-2xl font-bold mb-2">{selectedTicket.subject}</h1>
                <div className="flex items-center gap-3">
                  {getStatusBadge(selectedTicket.status)}
                  <Badge variant="secondary">{selectedTicket.category}</Badge>
                  <span className="text-sm text-muted-foreground">
                    Created {new Date(selectedTicket.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>

            {/* Original Message */}
            <div className="mb-6 p-4 bg-zinc-800/50 rounded-lg">
              <p className="text-sm text-muted-foreground mb-2">Your message:</p>
              <p className="text-foreground">{selectedTicket.message}</p>
            </div>

            {/* Responses */}
            {selectedTicket.responses && selectedTicket.responses.length > 0 && (
              <div className="space-y-4">
                <h3 className="font-semibold">Responses</h3>
                {selectedTicket.responses.map(response => (
                  <div 
                    key={response.id} 
                    className="p-4 bg-violet-950/20 border border-violet-500/20 rounded-lg"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Badge className="bg-violet-500/20 text-violet-400 border-violet-500/30">
                        Support Team
                      </Badge>
                      <span className="text-sm text-muted-foreground">
                        {response.admin_name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {new Date(response.created_at).toLocaleString()}
                      </span>
                    </div>
                    <p className="text-foreground">{response.response}</p>
                  </div>
                ))}
              </div>
            )}

            {selectedTicket.responses?.length === 0 && (
              <div className="text-center py-8">
                <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">
                  Awaiting response from our support team
                </p>
              </div>
            )}
          </Card>
        </div>
      ) : (
        /* Ticket List View */
        <div className="max-w-4xl">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-bold mb-2">Helpdesk</h1>
              <p className="text-muted-foreground">
                Need help? Create a support ticket and we'll get back to you
              </p>
            </div>
            {!showForm && (
              <Button 
                onClick={() => setShowForm(true)}
                className="bg-violet-500 hover:bg-violet-600"
                data-testid="new-ticket-btn"
              >
                <Plus className="w-4 h-4 mr-2" />
                New Ticket
              </Button>
            )}
          </div>

          {/* Create Ticket Form */}
          {showForm && (
            <Card className="p-6 bg-zinc-900/50 border-zinc-800 mb-8">
              <h2 className="text-xl font-semibold mb-4">Create Support Ticket</h2>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="category">Category</Label>
                  <Select 
                    value={formData.category} 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, category: value }))}
                  >
                    <SelectTrigger className="input-field" data-testid="ticket-category">
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map(cat => (
                        <SelectItem key={cat.id} value={cat.id}>{cat.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="subject">Subject</Label>
                  <Input
                    id="subject"
                    value={formData.subject}
                    onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                    placeholder="Brief summary of your issue"
                    className="input-field"
                    required
                    data-testid="ticket-subject"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="message">Message</Label>
                  <Textarea
                    id="message"
                    value={formData.message}
                    onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                    placeholder="Describe your issue in detail..."
                    className="input-field min-h-[120px]"
                    required
                    data-testid="ticket-message"
                  />
                </div>

                <div className="flex gap-3">
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="bg-violet-500 hover:bg-violet-600"
                    data-testid="submit-ticket-btn"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Creating...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-2" />
                        Create Ticket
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

          {/* Tickets List */}
          <div>
            <h2 className="text-xl font-semibold mb-4">My Tickets</h2>
            
            {loading ? (
              <div className="space-y-4">
                {[1, 2].map(i => (
                  <Card key={i} className="p-4 bg-zinc-900/50 border-zinc-800 animate-pulse">
                    <div className="h-6 bg-zinc-800 rounded w-1/3 mb-2"></div>
                    <div className="h-4 bg-zinc-800 rounded w-2/3"></div>
                  </Card>
                ))}
              </div>
            ) : tickets.length === 0 ? (
              <Card className="p-8 text-center bg-zinc-900/50 border-zinc-800">
                <HelpCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-medium mb-2">No tickets yet</h3>
                <p className="text-muted-foreground mb-4">
                  Create a ticket if you need assistance
                </p>
                {!showForm && (
                  <Button 
                    onClick={() => setShowForm(true)}
                    className="bg-violet-500 hover:bg-violet-600"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Create Ticket
                  </Button>
                )}
              </Card>
            ) : (
              <div className="space-y-4">
                {tickets.map(ticket => (
                  <Card 
                    key={ticket.id} 
                    className="p-4 bg-zinc-900/50 border-zinc-800 cursor-pointer hover:border-violet-500/30 transition-colors"
                    onClick={() => setSelectedTicket(ticket)}
                    data-testid={`ticket-${ticket.id}`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-semibold">{ticket.subject}</h3>
                          {getStatusBadge(ticket.status)}
                        </div>
                        <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
                          {ticket.message}
                        </p>
                        <div className="flex items-center gap-3 text-sm text-muted-foreground">
                          <Badge variant="secondary">{ticket.category}</Badge>
                          {ticket.responses?.length > 0 && (
                            <span className="flex items-center gap-1">
                              <MessageCircle className="w-3 h-3" />
                              {ticket.responses.length} response{ticket.responses.length !== 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(ticket.created_at).toLocaleDateString()}
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Helpdesk;
