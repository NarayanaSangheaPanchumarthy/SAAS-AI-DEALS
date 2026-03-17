import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { 
  Sparkles, 
  TrendingUp, 
  Shield, 
  Zap, 
  ArrowRight, 
  Star,
  CheckCircle2,
  Brain,
  BarChart3,
  Clock
} from 'lucide-react';

const Landing = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: Brain,
      title: 'AI Deal Analysis',
      description: 'Get instant AI-powered insights on every deal including ROI score, pros & cons, and personalized recommendations.'
    },
    {
      icon: TrendingUp,
      title: 'ROI Intelligence',
      description: 'Our AI calculates the true ROI potential of each deal based on features, pricing, and market positioning.'
    },
    {
      icon: Zap,
      title: 'Smart Comparisons',
      description: 'Compare multiple tools side-by-side with AI-generated comparison tables and winner recommendations.'
    },
    {
      icon: Clock,
      title: 'Deal Alerts',
      description: 'Get notified about expiring deals, price drops, and new opportunities matching your interests.'
    }
  ];

  const testimonials = [
    {
      name: 'Sarah Chen',
      role: 'Startup Founder',
      content: 'The AI insights saved me hours of research. Found 3 lifetime deals that transformed our workflow.',
      rating: 5
    },
    {
      name: 'Marcus Johnson',
      role: 'Marketing Director',
      content: 'Finally, a deals platform that actually helps you decide. The ROI scores are spot-on.',
      rating: 5
    },
    {
      name: 'Elena Rodriguez',
      role: 'Freelance Designer',
      content: 'Best investment I made this year. The comparison tool alone is worth the Pro subscription.',
      rating: 5
    }
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 glass border-b border-zinc-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-semibold">SaaS Deals AI</span>
            </div>
            
            <div className="flex items-center gap-4">
              <Button 
                variant="ghost" 
                className="text-muted-foreground hover:text-foreground"
                onClick={() => navigate('/login')}
                data-testid="nav-login-btn"
              >
                Sign In
              </Button>
              <Button 
                className="bg-white text-zinc-900 hover:bg-zinc-200"
                onClick={() => navigate('/register')}
                data-testid="nav-register-btn"
              >
                Get Started Free
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-4 hero-gradient overflow-hidden">
        <div className="max-w-7xl mx-auto text-center">
          <Badge className="mb-6 bg-violet-500/10 text-violet-400 border-violet-500/30 px-4 py-1.5">
            <Sparkles className="w-3 h-3 mr-2" />
            AI-Powered Deal Intelligence
          </Badge>
          
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
            Stop Guessing.
            <br />
            <span className="gradient-text">Start Knowing.</span>
          </h1>
          
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto mb-8">
            The only SaaS deals platform with AI-powered insights. Know if a deal is worth it, 
            who it's for, and how it compares — before you buy.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-12">
            <Button 
              size="lg" 
              className="bg-white text-zinc-900 hover:bg-zinc-200 px-8 h-12 text-base"
              onClick={() => navigate('/register')}
              data-testid="hero-cta-btn"
            >
              Start Finding Deals
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
            <Button 
              size="lg" 
              variant="outline" 
              className="border-zinc-700 hover:bg-zinc-800 px-8 h-12 text-base"
              onClick={() => navigate('/login')}
              data-testid="hero-demo-btn"
            >
              View Demo
            </Button>
          </div>

          {/* Stats */}
          <div className="flex flex-wrap justify-center gap-8 text-center">
            <div>
              <div className="text-3xl font-bold text-white">500+</div>
              <div className="text-sm text-muted-foreground">Curated Deals</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-white">$2M+</div>
              <div className="text-sm text-muted-foreground">User Savings</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-white">10K+</div>
              <div className="text-sm text-muted-foreground">Happy Users</div>
            </div>
          </div>
        </div>

        {/* Decorative elements */}
        <div className="absolute top-1/2 left-0 w-96 h-96 bg-violet-500/10 rounded-full blur-3xl -translate-y-1/2 -translate-x-1/2" />
        <div className="absolute top-1/3 right-0 w-96 h-96 bg-fuchsia-500/10 rounded-full blur-3xl translate-x-1/2" />
      </section>

      {/* Features Section */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-semibold tracking-tight mb-4">
              AI That Actually Helps You Decide
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              Not just another deals list. Get intelligent analysis that saves you time and money.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {features.map((feature, index) => (
              <div 
                key={index}
                className="deal-card p-6 stagger-item"
              >
                <div className="w-12 h-12 rounded-xl bg-violet-500/10 flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-violet-400" />
                </div>
                <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
                <p className="text-muted-foreground">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI Insights Preview */}
      <section className="py-20 px-4 bg-zinc-900/50">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div>
              <Badge className="mb-4 bg-emerald-500/10 text-emerald-400 border-emerald-500/30">
                Powered by GPT-5.2
              </Badge>
              <h2 className="text-3xl md:text-4xl font-semibold tracking-tight mb-4">
                Every Deal Gets
                <br />
                <span className="text-violet-400">AI Analysis</span>
              </h2>
              <p className="text-muted-foreground mb-6">
                Our AI analyzes every deal and generates comprehensive insights including 
                ROI scores, target audience recommendations, and honest pros & cons.
              </p>
              
              <ul className="space-y-3">
                {[
                  'ROI Score (0-100) based on value metrics',
                  '"Is This Worth It?" AI recommendation',
                  'Target audience identification',
                  'Feature comparison with alternatives'
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-3">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0" />
                    <span className="text-foreground">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="ai-insight-panel">
              <div className="flex items-center gap-2 mb-4">
                <Brain className="w-5 h-5 text-violet-400" />
                <span className="text-sm font-medium text-violet-400">AI Insights</span>
              </div>
              
              <div className="space-y-4">
                <div>
                  <div className="text-sm text-muted-foreground mb-1">ROI Score</div>
                  <div className="flex items-center gap-3">
                    <div className="text-4xl font-bold text-emerald-400">87</div>
                    <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                      Excellent Value
                    </Badge>
                  </div>
                </div>
                
                <div>
                  <div className="text-sm text-muted-foreground mb-2">Worth Buying?</div>
                  <p className="text-foreground">
                    <span className="text-emerald-400 font-semibold">Yes</span> — Excellent lifetime value 
                    with 67% savings. Best for marketing teams and content creators.
                  </p>
                </div>

                <div>
                  <div className="text-sm text-muted-foreground mb-2">Best For</div>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="secondary">Marketing Teams</Badge>
                    <Badge variant="secondary">Startups</Badge>
                    <Badge variant="secondary">Agencies</Badge>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-semibold tracking-tight mb-4">
              Trusted by Deal Hunters
            </h2>
            <p className="text-muted-foreground">
              Join thousands who make smarter SaaS decisions.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((testimonial, index) => (
              <div key={index} className="deal-card p-6">
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-foreground mb-4">"{testimonial.content}"</p>
                <div>
                  <div className="font-medium">{testimonial.name}</div>
                  <div className="text-sm text-muted-foreground">{testimonial.role}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Preview */}
      <section className="py-20 px-4 bg-zinc-900/50">
        <div className="max-w-7xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight mb-4">
            Simple, Transparent Pricing
          </h2>
          <p className="text-muted-foreground mb-12 max-w-2xl mx-auto">
            Start free and upgrade when you need more. No hidden fees.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
            {/* Free Plan */}
            <div className="deal-card p-8 text-left">
              <div className="text-lg font-medium mb-2">Free</div>
              <div className="text-4xl font-bold mb-4">$0<span className="text-lg font-normal text-muted-foreground">/mo</span></div>
              <ul className="space-y-3 mb-6">
                {['Browse all deals', 'Basic filters', 'View 5 AI insights/day', 'Watchlist (5 items)'].map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    {item}
                  </li>
                ))}
              </ul>
              <Button 
                variant="outline" 
                className="w-full border-zinc-700"
                onClick={() => navigate('/register')}
                data-testid="pricing-free-btn"
              >
                Get Started
              </Button>
            </div>

            {/* Pro Plan */}
            <div className="deal-card p-8 text-left gradient-border">
              <Badge className="mb-2 bg-violet-500/10 text-violet-400 border-violet-500/30">
                Most Popular
              </Badge>
              <div className="text-lg font-medium mb-2">Pro</div>
              <div className="text-4xl font-bold mb-4">$10<span className="text-lg font-normal text-muted-foreground">/mo</span></div>
              <ul className="space-y-3 mb-6">
                {[
                  'Everything in Free',
                  'Unlimited AI insights',
                  'Deal comparison tool',
                  'Unlimited watchlist',
                  'Early deal alerts',
                  'Priority support'
                ].map((item, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-violet-400" />
                    {item}
                  </li>
                ))}
              </ul>
              <Button 
                className="w-full bg-violet-500 hover:bg-violet-600"
                onClick={() => navigate('/register')}
                data-testid="pricing-pro-btn"
              >
                Start Pro Trial
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-12">
            <h2 className="text-3xl md:text-4xl font-semibold tracking-tight mb-4">
              Frequently Asked Questions
            </h2>
            <p className="text-muted-foreground">
              Everything you need to know about SaaS Deals AI
            </p>
          </div>

          <div className="space-y-4">
            {[
              {
                q: "What is SaaS Deals Intelligence Platform?",
                a: "It's an AI-powered application that helps you discover, analyze, and decide on SaaS deals. Unlike traditional deal sites, we provide intelligent insights including ROI scores, pros & cons analysis, and 'Is it worth buying?' recommendations."
              },
              {
                q: "Why do I need this platform?",
                a: "Traditional deal sites leave you to research and evaluate deals yourself. Our AI analyzes every deal and provides actionable insights instantly, saving you hours of research time."
              },
              {
                q: "Who uses this platform?",
                a: "Startup founders, marketers, freelancers, agencies, and indie hackers - anyone looking to find the best SaaS tools at discounted prices with intelligent analysis."
              },
              {
                q: "How does the AI analysis work?",
                a: "Our AI (powered by GPT-5.2) analyzes each deal based on its features, pricing, and market positioning. It generates an ROI score (0-100), identifies pros and cons, and provides a 'Worth Buying?' recommendation."
              }
            ].map((faq, index) => (
              <div key={index} className="deal-card p-6">
                <h3 className="font-semibold text-lg mb-2">{faq.q}</h3>
                <p className="text-muted-foreground">{faq.a}</p>
              </div>
            ))}
          </div>

          <div className="text-center mt-8">
            <Button 
              variant="outline" 
              className="border-zinc-700"
              onClick={() => navigate('/faq')}
              data-testid="view-all-faq-btn"
            >
              View All FAQs
              <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="text-3xl md:text-4xl font-semibold tracking-tight mb-4">
            Ready to Find Your Next Deal?
          </h2>
          <p className="text-muted-foreground mb-8">
            Join thousands of founders, marketers, and indie hackers making smarter SaaS decisions.
          </p>
          <Button 
            size="lg" 
            className="bg-white text-zinc-900 hover:bg-zinc-200 px-8 h-12 text-base"
            onClick={() => navigate('/register')}
            data-testid="final-cta-btn"
          >
            Get Started — It's Free
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 border-t border-zinc-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
              <Sparkles className="w-3 h-3 text-white" />
            </div>
            <span className="text-sm text-muted-foreground">SaaS Deals AI © 2024</span>
          </div>
          <div className="flex items-center gap-6 text-sm text-muted-foreground">
            <a href="#" className="hover:text-foreground transition-colors">Privacy</a>
            <a href="#" className="hover:text-foreground transition-colors">Terms</a>
            <a href="#" className="hover:text-foreground transition-colors">Contact</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
