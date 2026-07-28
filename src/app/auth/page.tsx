'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { KeyRound, Mail, User, ShieldAlert, CheckCircle2 } from 'lucide-react';

const slides = [
  {
    image: '/auth-1.png',
    title: 'Discover Intelligence',
    quote: 'The search for meaning begins with smart semantic understanding and contextual search models.'
  },
  {
    image: '/auth-2.png',
    title: 'Orchestrate Pipelines',
    quote: 'Unifying large language models with enterprise-grade database scaffolds and caching layers.'
  },
  {
    image: '/auth-3.png',
    title: 'Accelerate Scaffolding',
    quote: 'Pre-configured auth, databases, and api rewrites designed to kickstart production-level AI development.'
  },
  {
    image: '/auth-4.png',
    title: 'High-Fidelity Telemetry',
    quote: 'Intuitive telemetry interfaces for tracking LLM tokens, latency distribution, and usage charts.'
  },
  {
    image: '/auth-5.png',
    title: 'Connected Networks',
    quote: 'Harness the power of context-aware vector databases and secure, low-latency API routes.'
  },
  {
    image: '/auth-6.png',
    title: 'Cognitive Automation',
    quote: 'Empowering development teams to deploy agentic coding workflows with maximum safety protocols.'
  }
];

export default function AuthPage() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/register';
    const payload = isLogin ? { email, password } : { email, password, name };

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Something went wrong');
      }

      if (isLogin) {
        setSuccess('Login successful! Redirecting...');
        setTimeout(() => {
          router.push('/workspace');
          router.refresh();
        }, 1000);
      } else {
        setSuccess('Registration successful! Please log in.');
        setIsLogin(true);
        setPassword('');
        setLoading(false);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'An error occurred');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-dvh w-full flex items-center justify-center bg-background text-foreground transition-colors duration-300 overflow-y-auto">
      {/* Split Pane Container */}
      <div className="w-full min-h-dvh grid grid-cols-1 lg:grid-cols-5">
        
        {/* Left Pane: Custom AI Brand Banner Slider (hidden on mobile, visible on desktop) */}
        <div className="hidden lg:flex lg:col-span-3 relative flex-col justify-between p-12 overflow-hidden border-r border-border/40 select-none">
          {/* Slider Background Images */}
          {slides.map((slide, idx) => (
            <div
              key={idx}
              className={`absolute inset-0 bg-cover bg-center transition-all duration-1000 ease-in-out ${
                idx === currentSlide 
                  ? 'opacity-100 scale-100 pointer-events-auto' 
                  : 'opacity-0 scale-105 pointer-events-none'
              }`}
              style={{
                backgroundImage: `url(${slide.image})`
              }}
            />
          ))}

          {/* Glassmorphic dark overlay overlaying the banner image */}
          <div className="absolute inset-0 bg-gradient-to-br from-black/85 via-black/40 to-black/95" />

          {/* Branding Content */}
          <div className="relative z-10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white text-black font-extrabold flex items-center justify-center text-xl shadow-lg">
              Ω
            </div>
            <span className="font-extrabold text-xl tracking-tight text-white drop-shadow-md">Thedal AI</span>
          </div>

          {/* Dynamic Animated Quotes / Titles Carousel */}
          <div className="relative z-10 h-36 flex flex-col justify-end">
            {slides.map((slide, idx) => (
              <div
                key={idx}
                className={`absolute inset-0 flex flex-col justify-end space-y-3 transition-all duration-700 ease-in-out ${
                  idx === currentSlide 
                    ? 'opacity-100 translate-y-0 pointer-events-auto' 
                    : 'opacity-0 translate-y-4 pointer-events-none'
                }`}
              >
                <h2 className="text-4xl font-extrabold text-white tracking-tight leading-tight max-w-sm drop-shadow-md">
                  {slide.title}
                </h2>
                <p className="text-zinc-200 text-sm max-w-md font-medium drop-shadow-sm leading-relaxed">
                  &quot;{slide.quote}&quot;
                </p>
              </div>
            ))}
          </div>

          {/* Slider Indicators and Footer */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex gap-1.5">
              {slides.map((_, idx) => (
                <button
                  key={idx}
                  onClick={() => setCurrentSlide(idx)}
                  className={`h-1 rounded-full transition-all duration-300 cursor-pointer ${
                    idx === currentSlide ? 'w-5 bg-white' : 'w-1 bg-white/30 hover:bg-white/50'
                  }`}
                  title={`Go to slide ${idx + 1}`}
                />
              ))}
            </div>
            <div className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wider drop-shadow-sm">
              © 2026 Thedal AI
            </div>
          </div>
        </div>

        {/* Right Pane: Authentication Forms */}
        <div className="lg:col-span-2 flex flex-col justify-center items-center p-6 sm:p-12 relative overflow-hidden bg-background">
          {/* Subtle background glow for aesthetics */}
          <div className="absolute top-[-10%] right-[-10%] w-[300px] h-[300px] rounded-full bg-foreground/[0.02] blur-[80px] pointer-events-none" />
          
          <div className="w-full max-w-md z-10 space-y-8">
            
            {/* Mobile Header Branding (visible only on mobile) */}
            <div className="text-center lg:hidden mb-6">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-foreground text-background font-bold text-2xl shadow-md mb-4">
                Ω
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
                Thedal AI
              </h1>
              <p className="text-zinc-500 text-xs mt-1">
                Full-Stack Conversational Dashboard Scaffold
              </p>
            </div>

            {/* Title / Description */}
            <div className="space-y-2">
              <h3 className="text-2xl font-extrabold tracking-tight text-foreground">
                {isLogin ? 'Welcome back' : 'Create an account'}
              </h3>
              <p className="text-zinc-500 text-xs font-semibold">
                {isLogin ? 'Enter your access credentials below' : 'Register your details to access the dashboard'}
              </p>
            </div>

            {/* Auth Card */}
            <div className="glass rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden border border-border/50">
              {/* Mode Switcher */}
              <div className="flex border-b border-border mb-6 pb-1">
                <button
                  type="button"
                  className={`flex-1 pb-3 text-sm font-bold uppercase tracking-wider transition-all relative cursor-pointer ${
                    isLogin ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                  }`}
                  onClick={() => {
                    setIsLogin(true);
                    setError('');
                    setSuccess('');
                  }}
                >
                  Log In
                  {isLogin && (
                    <span className="absolute bottom-[-1px] left-0 right-0 h-[2px] bg-foreground rounded-full" />
                  )}
                </button>
                <button
                  type="button"
                  className={`flex-1 pb-3 text-sm font-bold uppercase tracking-wider transition-all relative cursor-pointer ${
                    !isLogin ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                  }`}
                  onClick={() => {
                    setIsLogin(false);
                    setError('');
                    setSuccess('');
                  }}
                >
                  Register
                  {!isLogin && (
                    <span className="absolute bottom-[-1px] left-0 right-0 h-[2px] bg-foreground rounded-full" />
                  )}
                </button>
              </div>

              {/* Feedback Messages */}
              {error && (
                <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-3">
                  <ShieldAlert className="w-5 h-5 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {success && (
                <div className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 flex-shrink-0" />
                  <span>{success}</span>
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {!isLogin && (
                  <div className="space-y-1.5">
                    <label className="text-muted-foreground text-xs font-bold uppercase tracking-wider">
                      Full Name
                    </label>
                    <div className="relative">
                      <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-muted-foreground">
                        <User className="w-4 h-4" />
                      </span>
                      <input
                        type="text"
                        required={!isLogin}
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="John Doe"
                        className="w-full bg-muted/30 border border-border hover:border-muted-foreground/30 focus:border-primary/30 text-foreground rounded-xl py-3 pl-10 pr-4 text-sm outline-none transition-all placeholder:text-muted-foreground"
                      />
                    </div>
                  </div>
                )}

                <div className="space-y-1.5">
                  <label className="text-muted-foreground text-xs font-bold uppercase tracking-wider">
                    Email Address
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-muted-foreground">
                      <Mail className="w-4 h-4" />
                    </span>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@example.com"
                      className="w-full bg-muted/30 border border-border hover:border-muted-foreground/30 focus:border-primary/30 text-foreground rounded-xl py-3 pl-10 pr-4 text-sm outline-none transition-all placeholder:text-muted-foreground"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-muted-foreground text-xs font-bold uppercase tracking-wider">
                    Password
                  </label>
                  <div className="relative">
                    <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-muted-foreground">
                      <KeyRound className="w-4 h-4" />
                    </span>
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-muted/30 border border-border hover:border-muted-foreground/30 focus:border-primary/30 text-foreground rounded-xl py-3 pl-10 pr-4 text-sm outline-none transition-all placeholder:text-muted-foreground"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-foreground hover:opacity-95 text-background font-extrabold py-3 px-4 rounded-xl text-sm transition-all focus:outline-none focus:ring-2 focus:ring-foreground/50 active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none mt-6 flex items-center justify-center gap-2 cursor-pointer shadow-md hover:shadow-lg"
                >
                  {loading ? (
                    <span className="w-4 h-4 border-2 border-background/30 border-t-background rounded-full animate-spin" />
                  ) : isLogin ? (
                    'Access Dashboard'
                  ) : (
                    'Create Account'
                  )}
                </button>
              </form>
            </div>

            {/* Demo Credentials Alert */}
            {isLogin && (
              <div className="text-center text-[10px] text-muted-foreground">
                <span>Demo credentials: </span>
                <code className="text-foreground/80 bg-muted/30 px-2 py-0.5 rounded border border-border font-semibold">
                  admin@example.com
                </code>
                <span> / </span>
                <code className="text-foreground/80 bg-muted/30 px-2 py-0.5 rounded border border-border font-semibold">
                  password123
                </code>
              </div>
            )}

          </div>
        </div>
      </div>
    </div>
  );
}
