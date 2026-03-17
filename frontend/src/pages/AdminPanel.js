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
import { Switch } from '../components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '../components/ui/select';
import { 
  Shield, 
  Users, 
  Package, 
  BarChart3, 
  MessageCircle,
  CheckCircle2, 
  XCircle, 
  Clock,
  Crown,
  Ban,
  Edit,
  Trash2,
  Loader2,
  ArrowLeft,
  Send,
  TrendingUp
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '../lib/utils';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const AdminPanel = () => {
  const navigate = useNavigate();
  const { isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [submissions, setSubmissions] = useState([]);
  const [tickets, setTickets] = useState([]);
  
  // Dialogs
  const [approvalDialog, setApprovalDialog] = useState({ open: false, submission: null });
  const [userDialog, setUserDialog] = useState({ open: false, user: null });
  const [ticketDialog, setTicketDialog] = useState({ open: false, ticket: null });
  const [responseText, setResponseText] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (!isAdmin) {
      navigate('/dashboard');
      return;
    }
    fetchData();
  }, [isAdmin, navigate]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statsRes, usersRes, subRes, ticketsRes] = await Promise.all([
        axios.get(`${API}/admin/stats`),
        axios.get(`${API}/admin/users`),
        axios.get(`${API}/admin/submissions`),
        axios.get(`${API}/admin/tickets`)
      ]);
      
      setStats(statsRes.data);
      setUsers(usersRes.data.users || []);
      setSubmissions(subRes.data.submissions || []);
      setTickets(ticketsRes.data.tickets || []);
    } catch (error) {
      toast.error('Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  const handleApproveDeal = async (approved) => {
    setActionLoading(true);
    try {
      await axios.post(`${API}/admin/submissions/approve`, {
        deal_id: approvalDialog.submission.id,
        approved,
        rejection_reason: approved ? null : rejectionReason
      });
      
      toast.success(approved ? 'Deal approved!' : 'Deal rejected');
      setApprovalDialog({ open: false, submission: null });
      setRejectionReason('');
      fetchData();
    } catch (error) {
      toast.error('Failed to process approval');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateUser = async (userId, updates) => {
    setActionLoading(true);
    try {
      await axios.put(`${API}/admin/user`, {
        user_id: userId,
        ...updates
      });
      
      toast.success('User updated');
      setUserDialog({ open: false, user: null });
      fetchData();
    } catch (error) {
      toast.error('Failed to update user');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRespondTicket = async () => {
    if (!responseText.trim()) {
      toast.error('Please enter a response');
      return;
    }
    
    setActionLoading(true);
    try {
      await axios.post(`${API}/admin/ticket/${ticketDialog.ticket.id}/respond`, {
        ticket_id: ticketDialog.ticket.id,
        response: responseText
      });
      
      toast.success('Response sent');
      setTicketDialog({ open: false, ticket: null });
      setResponseText('');
      fetchData();
    } catch (error) {
      toast.error('Failed to send response');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateTicketStatus = async (ticketId, status) => {
    try {
      await axios.put(`${API}/admin/ticket/${ticketId}/status?status=${status}`);
      toast.success(`Ticket marked as ${status}`);
      fetchData();
    } catch (error) {
      toast.error('Failed to update status');
    }
  };

  const handleDeleteDeal = async (dealId) => {
    if (!window.confirm('Are you sure you want to delete this deal?')) return;
    
    try {
      await axios.delete(`${API}/admin/deal/${dealId}`);
      toast.success('Deal deleted');
      fetchData();
    } catch (error) {
      toast.error('Failed to delete deal');
    }
  };

  if (!isAdmin) {
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-violet-400" />
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-8">
      <Button 
        variant="ghost" 
        className="mb-6 text-muted-foreground hover:text-foreground"
        onClick={() => navigate('/dashboard')}
      >
        <ArrowLeft className="w-4 h-4 mr-2" />
        Back to Dashboard
      </Button>

      <div className="flex items-center gap-3 mb-8">
        <div className="w-12 h-12 rounded-xl bg-violet-500/20 flex items-center justify-center">
          <Shield className="w-6 h-6 text-violet-400" />
        </div>
        <div>
          <h1 className="text-3xl font-bold">Admin Panel</h1>
          <p className="text-muted-foreground">Manage deals, users, and support</p>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="bg-zinc-900 border border-zinc-800">
          <TabsTrigger value="overview" className="data-[state=active]:bg-violet-500">
            <BarChart3 className="w-4 h-4 mr-2" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="submissions" className="data-[state=active]:bg-violet-500">
            <Package className="w-4 h-4 mr-2" />
            Submissions
            {submissions.filter(s => s.status === 'pending').length > 0 && (
              <Badge className="ml-2 bg-amber-500/20 text-amber-400 border-0">
                {submissions.filter(s => s.status === 'pending').length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger value="users" className="data-[state=active]:bg-violet-500">
            <Users className="w-4 h-4 mr-2" />
            Users
          </TabsTrigger>
          <TabsTrigger value="tickets" className="data-[state=active]:bg-violet-500">
            <MessageCircle className="w-4 h-4 mr-2" />
            Support
            {tickets.filter(t => t.status === 'open').length > 0 && (
              <Badge className="ml-2 bg-amber-500/20 text-amber-400 border-0">
                {tickets.filter(t => t.status === 'open').length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="p-6 bg-zinc-900/50 border-zinc-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                  <Users className="w-5 h-5 text-blue-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{stats?.total_users || 0}</div>
                  <div className="text-sm text-muted-foreground">Total Users</div>
                </div>
              </div>
            </Card>

            <Card className="p-6 bg-zinc-900/50 border-zinc-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-violet-500/20 flex items-center justify-center">
                  <Crown className="w-5 h-5 text-violet-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{stats?.pro_users || 0}</div>
                  <div className="text-sm text-muted-foreground">Pro Users</div>
                </div>
              </div>
            </Card>

            <Card className="p-6 bg-zinc-900/50 border-zinc-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                  <Package className="w-5 h-5 text-emerald-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{stats?.total_deals || 0}</div>
                  <div className="text-sm text-muted-foreground">Total Deals</div>
                </div>
              </div>
            </Card>

            <Card className="p-6 bg-zinc-900/50 border-zinc-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
                  <Clock className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <div className="text-2xl font-bold">{stats?.pending_submissions || 0}</div>
                  <div className="text-sm text-muted-foreground">Pending Reviews</div>
                </div>
              </div>
            </Card>
          </div>

          {/* Signups Chart */}
          {stats?.signups_by_day && Object.keys(stats.signups_by_day).length > 0 && (
            <Card className="p-6 bg-zinc-900/50 border-zinc-800">
              <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-emerald-400" />
                Recent Signups (Last 30 Days)
              </h3>
              <div className="h-40 flex items-end gap-1">
                {Object.entries(stats.signups_by_day).slice(-14).map(([date, count]) => (
                  <div 
                    key={date}
                    className="flex-1 bg-violet-500/20 hover:bg-violet-500/40 transition-colors rounded-t"
                    style={{ height: `${Math.max(10, (count / Math.max(...Object.values(stats.signups_by_day))) * 100)}%` }}
                    title={`${date}: ${count} signups`}
                  />
                ))}
              </div>
            </Card>
          )}
        </TabsContent>

        {/* Submissions Tab */}
        <TabsContent value="submissions" className="space-y-4">
          {submissions.length === 0 ? (
            <Card className="p-8 text-center bg-zinc-900/50 border-zinc-800">
              <Package className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No deal submissions yet</p>
            </Card>
          ) : (
            submissions.map(sub => (
              <Card key={sub.id} className="p-4 bg-zinc-900/50 border-zinc-800">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold">{sub.name}</h3>
                      <Badge className={cn(
                        sub.status === 'pending' && "bg-amber-500/20 text-amber-400 border-amber-500/30",
                        sub.status === 'approved' && "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
                        sub.status === 'rejected' && "bg-red-500/20 text-red-400 border-red-500/30"
                      )}>
                        {sub.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">{sub.description}</p>
                    <div className="flex items-center gap-4 text-sm">
                      <span className="text-emerald-400">${sub.deal_price}</span>
                      <span className="text-muted-foreground">from ${sub.original_price}</span>
                      <Badge variant="secondary">{sub.category}</Badge>
                      <span className="text-muted-foreground">by {sub.submitted_by_name}</span>
                    </div>
                  </div>
                  {sub.status === 'pending' && (
                    <div className="flex gap-2">
                      <Button 
                        size="sm" 
                        className="bg-emerald-500 hover:bg-emerald-600"
                        onClick={() => setApprovalDialog({ open: true, submission: sub })}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="destructive"
                        onClick={() => {
                          setApprovalDialog({ open: true, submission: sub });
                          setRejectionReason('');
                        }}
                      >
                        <XCircle className="w-4 h-4" />
                      </Button>
                    </div>
                  )}
                </div>
              </Card>
            ))
          )}
        </TabsContent>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-4">
          {users.map(user => (
            <Card key={user.id} className="p-4 bg-zinc-900/50 border-zinc-800">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-zinc-800 flex items-center justify-center font-medium">
                    {user.name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{user.name}</span>
                      {user.is_admin && (
                        <Badge className="bg-violet-500/20 text-violet-400 border-violet-500/30">
                          Admin
                        </Badge>
                      )}
                      {user.is_pro && !user.is_admin && (
                        <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
                          Pro
                        </Badge>
                      )}
                      {user.is_banned && (
                        <Badge variant="destructive">Banned</Badge>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground">{user.email}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    Joined {new Date(user.created_at).toLocaleDateString()}
                  </span>
                  {!user.is_admin && (
                    <Button 
                      size="sm" 
                      variant="outline"
                      className="border-zinc-700"
                      onClick={() => setUserDialog({ open: true, user })}
                    >
                      <Edit className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </TabsContent>

        {/* Tickets Tab */}
        <TabsContent value="tickets" className="space-y-4">
          {tickets.length === 0 ? (
            <Card className="p-8 text-center bg-zinc-900/50 border-zinc-800">
              <MessageCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No support tickets yet</p>
            </Card>
          ) : (
            tickets.map(ticket => (
              <Card key={ticket.id} className="p-4 bg-zinc-900/50 border-zinc-800">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold">{ticket.subject}</h3>
                      <Badge className={cn(
                        ticket.status === 'open' && "bg-amber-500/20 text-amber-400 border-amber-500/30",
                        ticket.status === 'in_progress' && "bg-blue-500/20 text-blue-400 border-blue-500/30",
                        ticket.status === 'resolved' && "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                      )}>
                        {ticket.status}
                      </Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mb-2">{ticket.message}</p>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span>From: {ticket.user_name}</span>
                      <Badge variant="secondary">{ticket.category}</Badge>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      className="bg-violet-500 hover:bg-violet-600"
                      onClick={() => setTicketDialog({ open: true, ticket })}
                    >
                      <Send className="w-4 h-4 mr-1" />
                      Respond
                    </Button>
                    {ticket.status !== 'resolved' && (
                      <Button 
                        size="sm" 
                        variant="outline"
                        className="border-zinc-700"
                        onClick={() => handleUpdateTicketStatus(ticket.id, 'resolved')}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>

      {/* Approval Dialog */}
      <Dialog open={approvalDialog.open} onOpenChange={(open) => setApprovalDialog({ open, submission: null })}>
        <DialogContent className="bg-zinc-900 border-zinc-800">
          <DialogHeader>
            <DialogTitle>Review Deal Submission</DialogTitle>
            <DialogDescription>
              {approvalDialog.submission?.name}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label>Rejection Reason (if rejecting)</Label>
              <Textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Explain why this deal is being rejected..."
                className="input-field mt-2"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              className="border-zinc-700"
              onClick={() => setApprovalDialog({ open: false, submission: null })}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive"
              onClick={() => handleApproveDeal(false)}
              disabled={actionLoading}
            >
              {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Reject'}
            </Button>
            <Button 
              className="bg-emerald-500 hover:bg-emerald-600"
              onClick={() => handleApproveDeal(true)}
              disabled={actionLoading}
            >
              {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Approve'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* User Edit Dialog */}
      <Dialog open={userDialog.open} onOpenChange={(open) => setUserDialog({ open, user: null })}>
        <DialogContent className="bg-zinc-900 border-zinc-800">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>
              {userDialog.user?.email}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Label>Pro Status</Label>
              <Switch
                checked={userDialog.user?.is_pro}
                onCheckedChange={(checked) => handleUpdateUser(userDialog.user?.id, { is_pro: checked })}
              />
            </div>
            <div className="flex items-center justify-between">
              <Label>Banned</Label>
              <Switch
                checked={userDialog.user?.is_banned}
                onCheckedChange={(checked) => handleUpdateUser(userDialog.user?.id, { is_banned: checked })}
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              className="border-zinc-700"
              onClick={() => setUserDialog({ open: false, user: null })}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Ticket Response Dialog */}
      <Dialog open={ticketDialog.open} onOpenChange={(open) => setTicketDialog({ open, ticket: null })}>
        <DialogContent className="bg-zinc-900 border-zinc-800">
          <DialogHeader>
            <DialogTitle>Respond to Ticket</DialogTitle>
            <DialogDescription>
              {ticketDialog.ticket?.subject}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="p-3 bg-zinc-800/50 rounded-lg">
              <p className="text-sm">{ticketDialog.ticket?.message}</p>
            </div>
            <div>
              <Label>Your Response</Label>
              <Textarea
                value={responseText}
                onChange={(e) => setResponseText(e.target.value)}
                placeholder="Type your response..."
                className="input-field mt-2 min-h-[100px]"
              />
            </div>
          </div>
          
          <DialogFooter>
            <Button 
              variant="outline" 
              className="border-zinc-700"
              onClick={() => setTicketDialog({ open: false, ticket: null })}
            >
              Cancel
            </Button>
            <Button 
              className="bg-violet-500 hover:bg-violet-600"
              onClick={handleRespondTicket}
              disabled={actionLoading}
            >
              {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send Response'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPanel;
