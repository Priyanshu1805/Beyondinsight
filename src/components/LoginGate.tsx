import React, { useState, useEffect, useRef } from 'react';
import { Newspaper, Shield, Key, Eye, EyeOff, CheckCircle, ArrowRight, Sparkles, HelpCircle } from 'lucide-react';
import Hyperspeed, { HyperspeedEffectOptions } from './Hyperspeed';

interface LoginGateProps {
  onLoginSuccess: (email: string) => void;
  isLoggedIn: boolean;
  currentUserEmail: string | null;
  onLogout: () => void;
  isPortalActive: boolean;
  setIsPortalActive: (active: boolean) => void;
}

export default function LoginGate({
  onLoginSuccess,
  isLoggedIn,
  currentUserEmail,
  onLogout,
  isPortalActive,
  setIsPortalActive
}: LoginGateProps) {
  // Gating status
  const [countdown, setCountdown] = useState(15);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [loginComplete, setLoginComplete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Match screenshot layout and options
  const [showDemoForm, setShowDemoForm] = useState(false);
  const [isSpeedingUp, setIsSpeedingUp] = useState(false);

  // Hyperspeed component ref/speed control options
  const [effectOptions, setEffectOptions] = useState<HyperspeedEffectOptions>({
    distortion: 'turbulentDistortion',
    length: 400,
    roadWidth: 10,
    islandWidth: 2,
    lanesPerRoad: 4,
    fov: 90,
    fovSpeedUp: 150,
    speedUp: 0, // Controlled speedUp
    carLightsFade: 0.4,
    totalSideLightSticks: 20,
    lightPairsPerRoadWay: 40,
    shoulderLinesWidthPercentage: 0.05,
    brokenLinesWidthPercentage: 0.1,
    brokenLinesLengthPercentage: 0.5,
    lightStickWidth: [0.12, 0.5],
    lightStickHeight: [1.3, 1.7],
    movingAwaySpeed: [60, 80],
    movingCloserSpeed: [-120, -160],
    carLightsLength: [12, 80],
    carLightsRadius: [0.05, 0.14],
    carWidthPercentage: [0.3, 0.5],
    carShiftX: [-0.8, 0.8],
    carFloorSeparation: [0, 5],
    colors: {
      roadColor: 0x080808,
      islandColor: 0x0a0a0a,
      background: 0x000000,
      shoulderLines: 0xffffff,
      brokenLines: 0xffffff,
      leftCars: [0xd856bf, 0x6750a2, 0xc247ac],
      rightCars: [0x03b3c3, 0x0e5ea5, 0x324555],
      sticks: 0x03b3c3
    }
  });

  // Countdown timer for gating portal
  useEffect(() => {
    if (isLoggedIn || isPortalActive) return;

    const interval = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsPortalActive(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [isLoggedIn, isPortalActive]);

  // When speedUp is changed, trigger options memoized update
  const triggerSpeedUp = (speed: number, fov: number) => {
    setEffectOptions(prev => ({
      ...prev,
      speedUp: speed,
      fovSpeedUp: fov
    }));
  };

  // Click & hold feature on screen to accelerate the WebGL effect
  const handleMouseDown = () => {
    setIsSpeedingUp(true);
    triggerSpeedUp(5, 150);
  };

  const handleMouseUp = () => {
    setIsSpeedingUp(false);
    triggerSpeedUp(0, 90);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) return;

    setIsLoggingIn(true);
    setError(null);
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, password })
      });

      if (!response.ok) {
        const errData = await response.json();
        setError(errData.error || 'Invalid credentials');
        setIsLoggingIn(false);
        return;
      }

      // 1. Accelerate Hyperspeed WebGL shader (creating warp effect!)
      triggerSpeedUp(8, 160);

      // 2. Beautiful mock network handshake duration, then redirect
      setTimeout(() => {
        setLoginComplete(true);
        
        // Slow back down
        setTimeout(() => {
          setIsLoggingIn(false);
          setIsPortalActive(false);
          onLoginSuccess(email);
          setLoginComplete(false);
          triggerSpeedUp(0, 90);
        }, 800);
      }, 1500);
    } catch (err) {
      setError('Connection failed. Please try again.');
      setIsLoggingIn(false);
    }
  };

  // If already logged in, do not show any bar on the page - the profile bar has been moved to the Nav bar!
  if (isLoggedIn && !isPortalActive) {
    return null;
  }

  // Activating Banner when portal is loading
  if (!isPortalActive) {
    return (
      <div className="max-w-7xl mx-auto px-4 mt-6">
        <div className="bg-gradient-to-r from-slate-950 via-slate-900 to-slate-950 text-white rounded-2xl p-5 border border-slate-800 shadow-2xl relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Neon background blur */}
          <div className="absolute top-0 right-0 w-80 h-32 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-80 h-32 bg-fuchsia-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="flex items-center gap-4 relative z-10">
            {/* Beautiful custom red-gradient logo container instead of standard shield */}
            <div className="relative w-11 h-11 rounded-full bg-gradient-to-br from-red-500 to-rose-950 flex items-center justify-center shadow-lg shadow-rose-950/20 shrink-0">
              <div className="text-center text-white flex flex-col items-center justify-center scale-[0.62] leading-none font-bold">
                <span className="text-[9px] tracking-wider font-sans font-medium uppercase">Beyond•</span>
                <span className="text-[14px] font-serif -mt-0.5 tracking-tight">Insight</span>
              </div>
            </div>
            <div>
              <h4 className="font-semibold text-sm flex items-center gap-2 text-white">
                Beyond Insight Secure Portal
                <span className="bg-rose-500/10 text-rose-400 border border-rose-500/25 text-[10px] px-2 py-0.5 rounded font-mono uppercase">Active</span>
              </h4>
              <p className="text-xs text-slate-400 mt-1">
                A premium live news feed backdrop is activating in <span className="text-rose-400 font-bold font-mono text-sm">{countdown}s</span>. Directly redirecting you to your curated daily feed.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 relative z-10 w-full md:w-auto">
            <button
              onClick={() => setIsPortalActive(true)}
              className="flex-1 md:flex-none bg-white hover:bg-slate-100 text-slate-950 font-semibold px-4 py-2 rounded-lg text-xs transition-all shadow-lg shadow-white/5 active:scale-95 flex items-center justify-center gap-1.5"
            >
              Enter Portal Now <ArrowRight className="h-3 w-3" />
            </button>
            <button
              onClick={() => onLoginSuccess('guest_bypass@beyondinsight.com')}
              className="flex-1 md:flex-none border border-slate-700 hover:border-slate-500 bg-slate-900/50 hover:bg-slate-900 text-slate-300 px-4 py-2 rounded-lg text-xs transition-all flex items-center justify-center gap-1"
            >
              Skip Gate
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="fixed inset-0 z-[100] bg-black select-none overflow-hidden flex flex-col font-sans transition-all duration-700"
      onMouseDown={handleMouseDown}
      onMouseUp={handleMouseUp}
      onTouchStart={handleMouseDown}
      onTouchEnd={handleMouseUp}
    >
      {/* 1. Hyperspeed WebGL background canvas */}
      <div className="absolute inset-0 z-0 pointer-events-none">
        <Hyperspeed effectOptions={effectOptions} />
        {/* Deep vignette shadow overlay to match screenshot */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-transparent to-black/80 pointer-events-none" />
      </div>

      {/* 2. Top Header Navigation Bar (Matches screenshot layout) */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          {/* Circular red-gradient Beyond Insight logo replica */}
          <div className="relative w-10 h-10 rounded-full bg-gradient-to-br from-red-500 via-rose-600 to-rose-950 flex items-center justify-center shadow-lg pointer-events-none select-none">
            <div className="text-center text-white flex flex-col items-center justify-center scale-[0.6] leading-none font-bold">
              <span className="text-[8px] tracking-wider font-sans font-medium uppercase">Beyond•</span>
              <span className="text-[13px] font-serif -mt-0.5 tracking-tight">Insight</span>
            </div>
          </div>
          <span className="text-white font-semibold text-lg tracking-wide font-sans">
            Beyond Insight
          </span>
        </div>

        <div className="flex items-center gap-3">
          {isLoggedIn && (
            <button 
              type="button" 
              onClick={() => setIsPortalActive(false)}
              className="bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 hover:border-slate-600 font-semibold px-5 py-2.5 rounded-full text-xs transition-all active:scale-95 cursor-pointer"
            >
              Return to Feed
            </button>
          )}
          <button 
            type="button" 
            onClick={() => setShowDemoForm(true)}
            className="bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white font-bold px-6 py-2.5 rounded-full text-xs transition-all shadow-lg shadow-rose-950/20 active:scale-95 cursor-pointer"
          >
            Sign up / Register
          </button>
        </div>
      </div>

      {/* 3. Central Login / Landing Card (Matches Screenshot precisely) */}
      <div className="flex-1 flex items-center justify-center px-4 relative z-10">
        <div 
          className="w-full max-w-xl text-center flex flex-col items-center gap-8"
          onMouseDown={(e) => e.stopPropagation()} // Stop propagation inside the card so inputs work normally
          onTouchStart={(e) => e.stopPropagation()}
        >
          {/* Top Pill Indicator */}
          <div className="bg-white/5 backdrop-blur-md border border-white/10 px-3 py-1.5 rounded-full inline-flex items-center gap-2">
            <span className="bg-white text-black font-extrabold text-[9px] px-2 py-0.5 rounded-full uppercase tracking-wider scale-95">NEW</span>
            <span className="text-slate-300 text-xs">Just shipped v2.0</span>
          </div>

          {/* Conditional Layout: Demo Content Toggle (Form vs. Title Headline) */}
          {showDemoForm ? (
            <div className="w-full bg-slate-950/80 backdrop-blur-xl border border-white/15 rounded-3xl p-8 sm:p-10 text-left shadow-2xl relative overflow-hidden transition-all duration-300">
              {/* Card top subtle color blur matching Beyond Insight */}
              <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-500 via-rose-600 to-rose-950" />
              
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
                    Beyond Insight Portal
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    Enter subscribers email and personal access key.
                  </p>
                </div>
                <div className="relative w-9 h-9 rounded-full bg-gradient-to-br from-red-500 to-rose-950 flex items-center justify-center shadow-lg shrink-0">
                  <div className="text-center text-white flex flex-col items-center justify-center scale-[0.55] leading-none font-bold">
                    <span className="text-[7px] tracking-wider uppercase font-sans">Beyond•</span>
                    <span className="text-[11px] font-serif -mt-0.5 tracking-tight">Insight</span>
                  </div>
                </div>
              </div>

              <form onSubmit={handleLoginSubmit} className="flex flex-col gap-4">
                {/* Username Input */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Subscribers Email Address</label>
                  <div className="relative">
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="Enter your email"
                      className="w-full bg-white/5 border border-white/10 hover:border-white/20 focus:border-rose-500 rounded-xl py-3 px-4 text-sm text-white focus:outline-none transition-all focus:ring-1 focus:ring-rose-500"
                    />
                  </div>
                </div>

                {/* Password Input */}
                <div className="flex flex-col gap-1.5">
                  <div className="flex justify-between items-center">
                    <label className="text-[11px] font-mono uppercase tracking-wider text-slate-400">Personal Access key</label>
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="text-[10px] text-rose-400 hover:text-rose-300 transition-colors"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      placeholder="Access Key Code"
                      className="w-full bg-white/5 border border-white/10 hover:border-white/20 focus:border-rose-500 rounded-xl py-3 px-4 text-sm text-white focus:outline-none transition-all focus:ring-1 focus:ring-rose-500"
                    />
                  </div>
                </div>

                {/* Error feedback */}
                {error && (
                  <div className="bg-red-500/10 border border-red-500/20 rounded-xl p-3 text-xs text-red-400 font-semibold">
                    ⚠️ {error}
                  </div>
                )}

                {/* Submit Action Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-4">
                  <button
                    type="submit"
                    disabled={isLoggingIn}
                    className="w-full bg-gradient-to-r from-red-500 to-rose-600 hover:from-red-600 hover:to-rose-700 text-white font-bold py-3.5 px-6 rounded-xl text-sm transition-all shadow-lg shadow-rose-950/20 active:scale-95 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >
                    {isLoggingIn ? (
                      <span className="flex items-center gap-1.5">
                        <span className="h-3 w-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        Accessing Portal...
                      </span>
                    ) : (
                      <>
                        Access Portal <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEmail('guest@beyondinsight.com');
                      onLoginSuccess('guest@beyondinsight.com');
                    }}
                    className="w-full bg-white/5 hover:bg-white/10 text-white font-semibold py-3.5 px-6 rounded-xl text-sm transition-all border border-white/10 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    Explore as Guest
                  </button>
                </div>
              </form>
            </div>
          ) : (
            // The exact Landing page state shown in the screenshot
            <div className="flex flex-col items-center gap-8">
              <h1 className="text-4xl sm:text-6xl font-bold text-white tracking-tight leading-[1.1] transition-all">
                Click & hold to see the<br />
                real magic of<br />
                hyperspeed!
              </h1>

              <div className="flex items-center gap-4">
                <button
                  onMouseDown={handleMouseDown}
                  onMouseUp={handleMouseUp}
                  onTouchStart={handleMouseDown}
                  onTouchEnd={handleMouseUp}
                  onClick={() => setShowDemoForm(true)}
                  className={`bg-white hover:bg-slate-100 text-slate-950 font-bold py-3.5 px-8 rounded-full text-sm transition-all shadow-lg active:scale-95 cursor-pointer ${
                    isSpeedingUp ? 'scale-105 ring-4 ring-rose-500/50' : ''
                  }`}
                >
                  Get started
                </button>
                <button
                  onClick={() => setShowDemoForm(true)}
                  className="bg-white/5 hover:bg-white/10 text-white font-semibold py-3.5 px-8 rounded-full text-sm transition-all border border-white/10 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  Sign In
                </button>
              </div>
            </div>
          )}

          {/* Click and hold hint label (Shown in both states) */}
          <p className="text-[11px] font-mono tracking-widest text-slate-400 uppercase">
            {isSpeedingUp ? "⚡ Warp Engine Engaged ⚡" : "💡 Click 'Get started' or hold empty space to warp!"}
          </p>
        </div>
      </div>

      {/* 4. Bottom Switch / Controller Row */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 py-6 flex items-center justify-between mt-auto">
        <button
          onClick={() => setIsPortalActive(false)}
          className="text-slate-400 hover:text-white text-xs transition-colors flex items-center gap-1"
        >
          ← Return to site
        </button>

        <span className="text-slate-500 font-mono text-[10px] uppercase tracking-wider hidden sm:inline">
          📍 Live Digital RSS News Network Enabled
        </span>
      </div>
    </div>
  );
}
