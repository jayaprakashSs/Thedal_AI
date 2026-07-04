'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  MessageSquare, 
  Plus, 
  Send, 
  User, 
  Bot, 
  Compass, 
  PenTool, 
  Search, 
  Paperclip, 
  Mic, 
  PanelLeftClose, 
  PanelLeftOpen,
  ChevronDown,
  Sparkles
} from 'lucide-react';
import { useTheme } from '@/components/ThemeProvider';
import { CodeEditor } from '@/components/CodeEditor';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

function MessageContent({ content, role }: { content: string; role: 'user' | 'assistant' }) {
  const parts = content.split(/(```[\s\S]*?```)/g);

  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const lines = part.slice(3, -3).split('\n');
          const firstLine = lines[0].trim();
          const hasLang = firstLine && !firstLine.includes(' ') && firstLine.length < 15;
          const lang = hasLang ? firstLine : 'tsx';
          const codeLines = hasLang ? lines.slice(1) : lines;
          const code = codeLines.join('\n').trim();
          
          return (
            <CodeEditor
              key={index}
              lang={lang}
              title={`${lang.toUpperCase()} Block`}
              writing={role === 'assistant'}
              duration={2.5}
            >
              {code}
            </CodeEditor>
          );
        }
        return <span key={index} className="whitespace-pre-wrap">{part}</span>;
      })}
    </>
  );
}

interface ChatThread {
  id: string;
  title: string;
  messages: ChatMessage[];
  createdAt: Date;
}

export default function AIChatPanel() {
  const { isDark } = useTheme();
  const [threads, setThreads] = useState<ChatThread[]>([
    {
      id: '1',
      title: 'Resume Match Analysis',
      messages: [],
      createdAt: new Date(),
    },
    {
      id: '2',
      title: 'PostgreSQL Docker Setup',
      messages: [],
      createdAt: new Date(),
    },
  ]);
  const [activeThreadId, setActiveThreadId] = useState<string>('');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const activeThread = threads.find(t => t.id === activeThreadId);
  const messages = activeThread ? activeThread.messages : [];

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const handleStartNewChat = () => {
    const newId = Date.now().toString();
    const newThread: ChatThread = {
      id: newId,
      title: 'New Chat',
      messages: [],
      createdAt: new Date(),
    };
    setThreads(prev => [newThread, ...prev]);
    setActiveThreadId(newId);
  };

  const handleSelectThread = (id: string) => {
    setActiveThreadId(id);
  };

  const handleSend = async (textToSend?: string) => {
    const queryText = textToSend || input;
    if (!queryText.trim() || loading) return;

    let currentThreadId = activeThreadId;
    let isNew = false;
    let newThreadObj: ChatThread | null = null;
    const userMessage: ChatMessage = { role: 'user', content: queryText };

    // If no active thread, create one synchronously
    if (!currentThreadId) {
      currentThreadId = Date.now().toString();
      isNew = true;
      newThreadObj = {
        id: currentThreadId,
        title: queryText.length > 25 ? queryText.substring(0, 25) + '...' : queryText,
        messages: [userMessage],
        createdAt: new Date(),
      };
      setActiveThreadId(currentThreadId);
    }

    setInput('');
    setLoading(true);

    // Calculate updated messages list synchronously
    const thread = threads.find(t => t.id === currentThreadId);
    const existingMessages = thread ? thread.messages : [];
    const updatedMessages = isNew ? [userMessage] : [...existingMessages, userMessage];

    // Optimistically update threads state
    if (isNew && newThreadObj) {
      setThreads(prev => [newThreadObj!, ...prev]);
    } else {
      setThreads(prev => {
        return prev.map(t => {
          if (t.id === currentThreadId) {
            return {
              ...t,
              title: t.title === 'New Chat' 
                ? (queryText.length > 25 ? queryText.substring(0, 25) + '...' : queryText) 
                : t.title,
              messages: updatedMessages,
            };
          }
          return t;
        });
      });
    }

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: updatedMessages }),
      });

      if (!response.ok) {
        throw new Error('Failed to get answer from AI server.');
      }

      const data = await response.json();
      
      // Parse either raw OpenRouter completion structure or simplified backend structure
      const replyText = data.choices?.[0]?.message?.content || data.reply || 'No response from model.';
      const assistantMessage: ChatMessage = { role: 'assistant', content: replyText };

      // Update thread locally with AI reply
      setThreads(prev => {
        return prev.map(t => {
          if (t.id === currentThreadId) {
            return {
              ...t,
              messages: [...t.messages, assistantMessage],
            };
          }
          return t;
        });
      });
    } catch (err: any) {
      console.error(err);
      const errorMessage: ChatMessage = { 
        role: 'assistant', 
        content: `Error: ${err.message || 'Could not connect to OpenRouter server.'}` 
      };
      setThreads(prev => {
        return prev.map(t => {
          if (t.id === currentThreadId) {
            return { ...t, messages: [...t.messages, errorMessage] };
          }
          return t;
        });
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestionClick = (text: string) => {
    handleSend(text);
  };

  return (
    <div className="flex h-full w-full overflow-hidden bg-background relative">
      {/* Sidebar Panel */}
      <div 
        className={`h-full bg-card border-r border-border flex flex-col transition-all duration-300 ${
          sidebarOpen ? 'w-64 opacity-100' : 'w-0 opacity-0 pointer-events-none'
        }`}
      >
        {/* Top Actions */}
        <div className="p-3.5 space-y-2.5">
          <button
            onClick={handleStartNewChat}
            className="w-full flex items-center justify-between px-3.5 py-3 border border-border bg-muted/20 hover:bg-muted/40 text-xs text-foreground font-semibold rounded-xl transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer"
          >
            <span className="flex items-center gap-2">
              <Plus className="w-4 h-4" />
              New chat
            </span>
            <span className="text-[10px] text-muted-foreground border border-border px-1.5 py-0.5 rounded">⌘N</span>
          </button>
        </div>

        {/* Saved Chats Title */}
        <div className="px-4 py-2 text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
          Recent Chats
        </div>

        {/* Chats History List */}
        <div className="flex-1 overflow-y-auto px-2 space-y-1">
          {threads.map(t => (
            <button
              key={t.id}
              onClick={() => handleSelectThread(t.id)}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs text-left rounded-xl transition-all cursor-pointer ${
                activeThreadId === t.id 
                  ? 'bg-foreground/10 text-foreground font-semibold shadow-sm' 
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/20'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5 flex-shrink-0" />
              <span className="truncate flex-1">{t.title}</span>
            </button>
          ))}
          {threads.length === 0 && (
            <div className="text-muted-foreground text-center text-xs py-6">No recent chats</div>
          )}
        </div>

        {/* User Card */}
        <div className="p-3 border-t border-border bg-muted/10 flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-muted-foreground/25 text-foreground flex items-center justify-center text-xs font-bold">
            U
          </div>
          <div className="flex-1 truncate">
            <p className="text-[11px] font-semibold text-foreground leading-tight">Admin User</p>
            <p className="text-[9px] text-muted-foreground truncate">admin@example.com</p>
          </div>
        </div>
      </div>

      {/* Main Chat Interface */}
      <div className="flex-1 flex flex-col h-full bg-background relative">
        {/* Toggle Sidebar Button */}
        <button
          onClick={() => setSidebarOpen(!sidebarOpen)}
          className="absolute top-4 left-4 p-2 text-muted-foreground hover:text-foreground bg-muted/20 hover:bg-muted/40 rounded-lg border border-border z-30 transition-all cursor-pointer"
        >
          {sidebarOpen ? <PanelLeftClose className="w-4 h-4" /> : <PanelLeftOpen className="w-4 h-4" />}
        </button>

        {/* Header Title */}
        <div className="h-14 border-b border-border flex items-center justify-center select-none px-16 relative">
          <button 
            type="button" 
            className="flex items-center gap-1.5 px-3 py-1.5 hover:bg-muted rounded-xl transition-all font-semibold text-sm text-foreground/80 hover:text-foreground cursor-pointer"
          >
            <Sparkles className="w-4 h-4 text-purple-500 fill-purple-500/20" />
            <span className="font-bold text-sm tracking-wide">Thedal AI Analyst</span>
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
          </button>
        </div>

        {/* Message Container / Main Welcome Area */}
        <div className="flex-1 overflow-y-auto px-4 py-6 md:px-8 space-y-6">
          {messages.length === 0 ? (
            /* Welcome Screen (mimics ChatGPT landing) */
            <div className="h-full flex flex-col items-center justify-center max-w-lg mx-auto text-center space-y-8">
              <div className="space-y-3">
                <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-muted border border-border shadow-md text-foreground mb-2">
                  <Bot className="w-7 h-7" />
                </div>
                <h2 className="text-2xl font-extrabold tracking-tight text-foreground">
                  What's on your mind today?
                </h2>
                <p className="text-muted-foreground text-sm">
                  Ask questions about database performance, seed metrics, or code structures.
                </p>
              </div>

              {/* Suggestions Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 w-full">
                <button
                  onClick={() => handleSuggestionClick("Summarize the revenue metrics for the last 30 days.")}
                  className="flex flex-col items-center text-center p-5 bg-muted/25 border border-border hover:border-muted-foreground/30 rounded-2xl transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer group"
                >
                  <Compass className="w-6 h-6 text-muted-foreground mb-2.5 group-hover:text-foreground" />
                  <span className="text-xs font-bold text-foreground">Analyze metrics</span>
                  <span className="text-[10px] text-muted-foreground mt-1">Get summary reports</span>
                </button>

                <button
                  onClick={() => handleSuggestionClick("Give me a SQL query to fetch all metrics grouped by category.")}
                  className="flex flex-col items-center text-center p-5 bg-muted/25 border border-border hover:border-muted-foreground/30 rounded-2xl transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer group"
                >
                  <PenTool className="w-6 h-6 text-muted-foreground mb-2.5 group-hover:text-foreground" />
                  <span className="text-xs font-bold text-foreground">Write query</span>
                  <span className="text-[10px] text-muted-foreground mt-1">Draft postgres scripts</span>
                </button>

                <button
                  onClick={() => handleSuggestionClick("Explain the directory structure of this project.")}
                  className="flex flex-col items-center text-center p-5 bg-muted/25 border border-border hover:border-muted-foreground/30 rounded-2xl transition-all hover:scale-[1.01] active:scale-[0.99] cursor-pointer group"
                >
                  <Search className="w-6 h-6 text-muted-foreground mb-2.5 group-hover:text-foreground" />
                  <span className="text-xs font-bold text-foreground">Explain code</span>
                  <span className="text-[10px] text-muted-foreground mt-1">Explore directories</span>
                </button>
              </div>
            </div>
          ) : (
            /* Conversational Logs */
            <div className="space-y-6 max-w-2xl mx-auto">
              {messages.map((m, idx) => (
                <div 
                  key={idx} 
                  className={`flex gap-4 p-5 rounded-2xl ${
                    m.role === 'user' 
                      ? 'bg-muted/20 border border-border' 
                      : 'bg-muted/40'
                  }`}
                >
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center text-sm font-bold flex-shrink-0 ${
                    m.role === 'user' ? 'bg-foreground/10 text-foreground' : 'bg-foreground text-background'
                  }`}>
                    {m.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                  </div>
                  <div className="flex-1 space-y-1.5 overflow-hidden text-sm md:text-[15px] leading-relaxed text-foreground">
                    <MessageContent content={m.content} role={m.role} />
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex gap-4 p-5 rounded-2xl bg-muted/40 animate-pulse">
                  <div className="w-9 h-9 rounded-xl bg-foreground text-background flex items-center justify-center text-sm font-bold flex-shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="flex-1 py-2.5 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 bg-muted-foreground rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input Form Bar */}
        <div className="p-4 border-t border-border bg-card">
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(); }} 
            className="max-w-2xl mx-auto relative flex items-center"
          >
            {/* Left Action Icons */}
            <div className="absolute left-3.5 flex items-center gap-2 text-muted-foreground">
              <button type="button" className="hover:text-foreground p-0.5 cursor-pointer"><Paperclip className="w-4.5 h-4.5" /></button>
            </div>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={activeThreadId ? "Message Assistant..." : "Ask anything..."}
              className="w-full bg-muted/30 border border-border hover:border-muted-foreground/30 focus:border-primary/30 text-foreground rounded-2xl py-4 pl-12 pr-24 text-sm outline-none transition-all placeholder:text-muted-foreground"
            />

            {/* Right Action Icons */}
            <div className="absolute right-2 flex items-center gap-2">
              <button type="button" className="text-muted-foreground hover:text-foreground p-1 cursor-pointer"><Mic className="w-4.5 h-4.5" /></button>
              <button
                type="submit"
                disabled={!input.trim() || loading}
                className="bg-foreground text-background hover:opacity-90 disabled:bg-muted disabled:text-muted-foreground p-2 rounded-xl transition-all cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </form>
          <div className="text-center text-[10px] text-muted-foreground mt-2 select-none">
            Powered by Meta Llama 3.1 8B via OpenRouter. Thedal AI Assistant can make mistakes.
          </div>
        </div>
      </div>
    </div>
  );
}
