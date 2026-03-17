import React, { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Card } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { ScrollArea } from '../components/ui/scroll-area';
import { 
  MessageCircle, 
  Send, 
  Bot, 
  User, 
  Sparkles,
  Loader2,
  X,
  Minimize2,
  Maximize2
} from 'lucide-react';
import { cn } from '../lib/utils';

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const Chatbot = ({ isWidget = false, onClose }) => {
  const [messages, setMessages] = useState([
    {
      id: '1',
      type: 'bot',
      text: "Hi! I'm your AI assistant for SaaS Deals Intelligence Platform. Ask me anything about the platform - what it does, why it's useful, who it's for, or any features you'd like to know about!",
      timestamp: new Date().toISOString()
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId, setSessionId] = useState(null);
  const [isMinimized, setIsMinimized] = useState(false);
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMessage = {
      id: Date.now().toString(),
      type: 'user',
      text: input.trim(),
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await axios.post(`${API}/chatbot/message`, {
        message: userMessage.text,
        session_id: sessionId
      });

      if (!sessionId) {
        setSessionId(response.data.session_id);
      }

      const botMessage = {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        text: response.data.response,
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, botMessage]);
    } catch (error) {
      const errorMessage = {
        id: (Date.now() + 1).toString(),
        type: 'bot',
        text: "I'm sorry, I encountered an error. Please try again or contact support if the issue persists.",
        timestamp: new Date().toISOString(),
        isError: true
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const suggestedQuestions = [
    "What is this platform?",
    "Why do I need it?",
    "Who uses this?",
    "What features are included?"
  ];

  // Widget mode (floating chat)
  if (isWidget) {
    if (isMinimized) {
      return (
        <Button
          onClick={() => setIsMinimized(false)}
          className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-violet-500 hover:bg-violet-600 shadow-lg shadow-violet-500/30 z-50"
          data-testid="chatbot-widget-btn"
        >
          <MessageCircle className="w-6 h-6" />
        </Button>
      );
    }

    return (
      <Card className="fixed bottom-6 right-6 w-96 h-[500px] flex flex-col bg-zinc-900 border-zinc-800 shadow-2xl z-50 animate-in slide-in-from-bottom-4">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-zinc-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-violet-500/20 flex items-center justify-center">
              <Bot className="w-4 h-4 text-violet-400" />
            </div>
            <div>
              <div className="font-medium text-sm">AI Assistant</div>
              <div className="text-xs text-emerald-400 flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400"></span>
                Online
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button 
              variant="ghost" 
              size="icon" 
              className="w-8 h-8"
              onClick={() => setIsMinimized(true)}
            >
              <Minimize2 className="w-4 h-4" />
            </Button>
            <Button 
              variant="ghost" 
              size="icon" 
              className="w-8 h-8"
              onClick={onClose}
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Messages */}
        <ScrollArea className="flex-1 p-4" ref={scrollRef}>
          <div className="space-y-4">
            {messages.map(msg => (
              <div
                key={msg.id}
                className={cn(
                  "flex gap-2",
                  msg.type === 'user' ? "justify-end" : "justify-start"
                )}
              >
                {msg.type === 'bot' && (
                  <div className="w-7 h-7 rounded-full bg-violet-500/20 flex items-center justify-center shrink-0">
                    <Bot className="w-3.5 h-3.5 text-violet-400" />
                  </div>
                )}
                <div
                  className={cn(
                    "max-w-[80%] rounded-xl px-3 py-2 text-sm",
                    msg.type === 'user' 
                      ? "bg-violet-500 text-white" 
                      : msg.isError 
                        ? "bg-red-950/50 text-red-400 border border-red-500/20"
                        : "bg-zinc-800 text-foreground"
                  )}
                >
                  {msg.text}
                </div>
                {msg.type === 'user' && (
                  <div className="w-7 h-7 rounded-full bg-zinc-700 flex items-center justify-center shrink-0">
                    <User className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex gap-2">
                <div className="w-7 h-7 rounded-full bg-violet-500/20 flex items-center justify-center">
                  <Bot className="w-3.5 h-3.5 text-violet-400" />
                </div>
                <div className="bg-zinc-800 rounded-xl px-3 py-2">
                  <Loader2 className="w-4 h-4 animate-spin text-muted-foreground" />
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Quick Questions */}
        {messages.length <= 2 && (
          <div className="px-4 pb-2">
            <div className="flex flex-wrap gap-2">
              {suggestedQuestions.map((q, i) => (
                <Button
                  key={i}
                  variant="outline"
                  size="sm"
                  className="text-xs border-zinc-700 hover:bg-zinc-800"
                  onClick={() => {
                    setInput(q);
                    setTimeout(() => handleSend(), 100);
                  }}
                >
                  {q}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="p-4 border-t border-zinc-800">
          <div className="flex gap-2">
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask me anything..."
              className="input-field text-sm"
              disabled={loading}
              data-testid="chatbot-input"
            />
            <Button 
              onClick={handleSend}
              disabled={!input.trim() || loading}
              className="bg-violet-500 hover:bg-violet-600"
              data-testid="chatbot-send"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  // Full page mode
  return (
    <div className="p-6 lg:p-8 max-w-4xl mx-auto">
      <div className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-3xl font-bold">AI Assistant</h1>
          <Badge className="bg-violet-500/10 text-violet-400 border-violet-500/30">
            <Sparkles className="w-3 h-3 mr-1" />
            GPT-5.2 Powered
          </Badge>
        </div>
        <p className="text-muted-foreground">
          Ask me anything about SaaS Deals Intelligence Platform
        </p>
      </div>

      <Card className="bg-zinc-900/50 border-zinc-800 h-[600px] flex flex-col">
        {/* Messages */}
        <ScrollArea className="flex-1 p-6" ref={scrollRef}>
          <div className="space-y-6">
            {messages.map(msg => (
              <div
                key={msg.id}
                className={cn(
                  "flex gap-3",
                  msg.type === 'user' ? "justify-end" : "justify-start"
                )}
              >
                {msg.type === 'bot' && (
                  <div className="w-10 h-10 rounded-full bg-violet-500/20 flex items-center justify-center shrink-0">
                    <Bot className="w-5 h-5 text-violet-400" />
                  </div>
                )}
                <div
                  className={cn(
                    "max-w-[70%] rounded-xl px-4 py-3",
                    msg.type === 'user' 
                      ? "bg-violet-500 text-white" 
                      : msg.isError 
                        ? "bg-red-950/50 text-red-400 border border-red-500/20"
                        : "bg-zinc-800 text-foreground"
                  )}
                >
                  {msg.text}
                </div>
                {msg.type === 'user' && (
                  <div className="w-10 h-10 rounded-full bg-zinc-700 flex items-center justify-center shrink-0">
                    <User className="w-5 h-5" />
                  </div>
                )}
              </div>
            ))}
            {loading && (
              <div className="flex gap-3">
                <div className="w-10 h-10 rounded-full bg-violet-500/20 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-violet-400" />
                </div>
                <div className="bg-zinc-800 rounded-xl px-4 py-3">
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-muted-foreground">Thinking...</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </ScrollArea>

        {/* Quick Questions */}
        {messages.length <= 2 && (
          <div className="px-6 pb-4">
            <p className="text-sm text-muted-foreground mb-3">Suggested questions:</p>
            <div className="flex flex-wrap gap-2">
              {suggestedQuestions.map((q, i) => (
                <Button
                  key={i}
                  variant="outline"
                  size="sm"
                  className="border-zinc-700 hover:bg-zinc-800"
                  onClick={() => {
                    setInput(q);
                    inputRef.current?.focus();
                  }}
                >
                  {q}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="p-6 border-t border-zinc-800">
          <div className="flex gap-3">
            <Input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Type your question..."
              className="input-field"
              disabled={loading}
              data-testid="chatbot-input-full"
            />
            <Button 
              onClick={handleSend}
              disabled={!input.trim() || loading}
              className="bg-violet-500 hover:bg-violet-600 px-6"
              data-testid="chatbot-send-full"
            >
              <Send className="w-4 h-4 mr-2" />
              Send
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default Chatbot;
