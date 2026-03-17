import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '../components/ui/accordion';
import { 
  Sparkles, 
  ArrowLeft, 
  Search,
  HelpCircle,
  Zap,
  CreditCard,
  MessageCircle
} from 'lucide-react';

const FAQ = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');

  const faqs = [
    {
      id: "1",
      question: "What is SaaS Deals Intelligence Platform?",
      answer: "SaaS Deals Intelligence Platform is an AI-powered application that helps you discover, analyze, and decide on SaaS deals. Unlike traditional deal sites that just list products, we provide intelligent insights including ROI scores (0-100), pros & cons analysis, target audience recommendations, and 'Is it worth buying?' verdicts powered by GPT-5.2.",
      category: "general"
    },
    {
      id: "2",
      question: "Why do I need this platform?",
      answer: "Traditional deal sites leave you to research and evaluate deals yourself, which is time-consuming. Our platform uses AI to analyze every deal and provide actionable insights instantly. You'll know the ROI potential, who the deal is best for, and whether it's worth buying - saving hours of research time.",
      category: "general"
    },
    {
      id: "3",
      question: "Who uses this platform?",
      answer: "Our platform is designed for startup founders, marketers, freelancers, agencies, and indie hackers - anyone looking to find the best SaaS tools at discounted prices. Whether you're building a new startup or optimizing your existing tech stack, our AI insights help you make smarter purchasing decisions.",
      category: "general"
    },
    {
      id: "4",
      question: "How does the AI analysis work?",
      answer: "Our AI (powered by OpenAI GPT-5.2) analyzes each deal based on its features, pricing, category, and market positioning. It generates an ROI score (0-100), identifies pros and cons, determines the target audience, and provides a 'Worth Buying?' recommendation. The analysis is objective and data-driven.",
      category: "features"
    },
    {
      id: "5",
      question: "What's the difference between Free and Pro plans?",
      answer: "Free users can browse all deals, use basic filters, and view 5 AI insights per day with a 5-item watchlist limit. Pro members ($10/month or $99/year) get unlimited AI insights, the deal comparison tool, unlimited watchlist, early deal alerts, and priority support.",
      category: "pricing"
    },
    {
      id: "6",
      question: "Can I submit my own deals?",
      answer: "Yes! Registered users can submit deals they've found for inclusion in our platform. Submitted deals go through an admin review process to ensure quality and accuracy. Once approved, your deal will be published with full AI analysis.",
      category: "features"
    },
    {
      id: "7",
      question: "How does the deal comparison tool work?",
      answer: "The comparison tool lets you select up to 4 deals and view them side-by-side. Our AI generates a comparison table with pricing, features, and ROI scores, plus a winner recommendation based on overall value. It's perfect for choosing between similar tools.",
      category: "features"
    },
    {
      id: "8",
      question: "What are lifetime deals?",
      answer: "Lifetime deals are one-time purchases that give you permanent access to a SaaS product without recurring subscription fees. They typically offer significant savings over time. Our platform highlights lifetime deals and factors this into ROI calculations.",
      category: "general"
    },
    {
      id: "9",
      question: "How do I get support?",
      answer: "You can use our AI chatbot for instant answers to common questions, or submit a support ticket through the Helpdesk section for personalized assistance. Pro members receive priority support with faster response times.",
      category: "support"
    },
    {
      id: "10",
      question: "Is my payment information secure?",
      answer: "Yes, absolutely. We use Stripe for all payment processing, which is PCI-DSS compliant and used by millions of businesses worldwide. We never store your credit card information on our servers.",
      category: "pricing"
    }
  ];

  const categories = [
    { id: 'all', label: 'All Questions', icon: HelpCircle },
    { id: 'general', label: 'General', icon: Sparkles },
    { id: 'features', label: 'Features', icon: Zap },
    { id: 'pricing', label: 'Pricing', icon: CreditCard },
    { id: 'support', label: 'Support', icon: MessageCircle }
  ];

  const filteredFaqs = faqs.filter(faq => {
    const matchesSearch = searchQuery === '' || 
      faq.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
      faq.answer.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory === 'all' || faq.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-zinc-800 bg-zinc-950/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-4xl mx-auto px-4 py-4 flex items-center justify-between">
          <Button 
            variant="ghost" 
            onClick={() => navigate(-1)}
            className="text-muted-foreground hover:text-foreground"
            data-testid="faq-back-btn"
          >
            <ArrowLeft className="w-4 h-4 mr-2" />
            Back
          </Button>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold">SaaS Deals AI</span>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="py-16 px-4 hero-gradient">
        <div className="max-w-4xl mx-auto text-center">
          <Badge className="mb-4 bg-violet-500/10 text-violet-400 border-violet-500/30">
            <HelpCircle className="w-3 h-3 mr-2" />
            Help Center
          </Badge>
          <h1 className="text-4xl font-bold mb-4">Frequently Asked Questions</h1>
          <p className="text-lg text-muted-foreground mb-8">
            Everything you need to know about SaaS Deals Intelligence Platform
          </p>

          {/* Search */}
          <div className="relative max-w-md mx-auto">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input
              placeholder="Search questions..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-12 input-field"
              data-testid="faq-search"
            />
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="py-8 px-4 border-b border-zinc-800">
        <div className="max-w-4xl mx-auto">
          <div className="flex flex-wrap justify-center gap-3">
            {categories.map(cat => (
              <Button
                key={cat.id}
                variant={activeCategory === cat.id ? "default" : "outline"}
                className={activeCategory === cat.id 
                  ? "bg-violet-500 hover:bg-violet-600" 
                  : "border-zinc-700 hover:bg-zinc-800"
                }
                onClick={() => setActiveCategory(cat.id)}
                data-testid={`faq-cat-${cat.id}`}
              >
                <cat.icon className="w-4 h-4 mr-2" />
                {cat.label}
              </Button>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ List */}
      <section className="py-12 px-4">
        <div className="max-w-4xl mx-auto">
          {filteredFaqs.length === 0 ? (
            <div className="text-center py-12">
              <HelpCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">No questions found</h3>
              <p className="text-muted-foreground">Try adjusting your search or category filter</p>
            </div>
          ) : (
            <Accordion type="single" collapsible className="space-y-4">
              {filteredFaqs.map((faq, index) => (
                <AccordionItem 
                  key={faq.id} 
                  value={faq.id}
                  className="bg-zinc-900/50 border border-zinc-800 rounded-xl px-6 data-[state=open]:border-violet-500/30"
                >
                  <AccordionTrigger className="text-left hover:no-underline py-5" data-testid={`faq-q-${faq.id}`}>
                    <div className="flex items-start gap-3">
                      <Badge variant="secondary" className="mt-1 text-xs shrink-0">
                        {faq.category}
                      </Badge>
                      <span className="font-medium">{faq.question}</span>
                    </div>
                  </AccordionTrigger>
                  <AccordionContent className="text-muted-foreground pb-5">
                    {faq.answer}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </div>
      </section>

      {/* CTA */}
      <section className="py-16 px-4 border-t border-zinc-800">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl font-bold mb-4">Still have questions?</h2>
          <p className="text-muted-foreground mb-6">
            Chat with our AI assistant or contact our support team
          </p>
          <div className="flex justify-center gap-4">
            <Button 
              className="bg-violet-500 hover:bg-violet-600"
              onClick={() => navigate('/dashboard/helpdesk')}
              data-testid="faq-contact-btn"
            >
              <MessageCircle className="w-4 h-4 mr-2" />
              Contact Support
            </Button>
            <Button 
              variant="outline"
              className="border-zinc-700"
              onClick={() => navigate('/dashboard')}
            >
              Browse Deals
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
};

export default FAQ;
