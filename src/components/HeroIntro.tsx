import React, { useRef } from 'react';
import LaserFlow from './LaserFlow';

interface HeroIntroProps {
  onSearchInput?: (query: string) => void;
  reduceMotion?: boolean;
}

export default function HeroIntro({ onSearchInput, reduceMotion = false }: HeroIntroProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (reduceMotion) return;
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    el.style.setProperty('--mx', `${x}px`);
    el.style.setProperty('--my', `${y}px`);
  };

  const handleMouseLeave = () => {
    if (reduceMotion) return;
    const el = containerRef.current;
    if (!el) return;
    el.style.setProperty('--mx', '-9999px');
    el.style.setProperty('--my', '-9999px');
  };

  return (
    <div 
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full min-h-[460px] md:min-h-[500px] bg-[#020205] flex flex-col justify-center items-center px-4 overflow-hidden py-16 text-center select-none cursor-default"
    >
      {/* 1. Volumetric cinematic glow backdrop to perfectly match screenshot */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        {/* Soft, beautiful primary rose/red glowing aura centered behind text */}
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] max-w-full aspect-[2/1] bg-rose-600/10 blur-[130px] rounded-full" />
        
        {/* Dynamic Interactive Spotlight Glow tracking the cursor */}
        {!reduceMotion && (
          <div 
            className="absolute w-[400px] h-[400px] bg-red-500/15 blur-[100px] rounded-full pointer-events-none"
            style={{
              left: 'calc(var(--mx, -9999px) - 200px)',
              top: 'calc(var(--my, -9999px) - 200px)',
            }}
          />
        )}

        {/* Ambient LaserFlow subtle stream behind text */}
        {!reduceMotion && (
          <div className="absolute inset-0 opacity-50 mix-blend-screen">
            <LaserFlow
              color="#ef4444" // solid vibrant red/rose stream
              horizontalBeamOffset={0.0}
              verticalBeamOffset={0.0}
              flowSpeed={0.35}
              wispSpeed={10.0}
              wispDensity={0.8}
              wispIntensity={4.0}
              fogIntensity={0.35}
              fogScale={0.3}
            />
          </div>
        )}

        {/* Top/Bottom smooth blending overlays */}
        <div className="absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-[#020205] to-transparent" />
        <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#020205] to-transparent" />
      </div>

      {/* 2. Pristine thin vertical grid lines at the bottom (fading up vertically), matching screenshot exactly */}
      <div className="absolute bottom-0 inset-x-0 h-16 pointer-events-none z-10 select-none">
        <div 
          className="w-full h-full opacity-35"
          style={{
            backgroundImage: `linear-gradient(to right, rgba(239, 68, 68, 0.3) 1px, transparent 1px)`,
            backgroundSize: '24px 100%',
            maskImage: 'linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)',
            WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,1) 0%, rgba(0,0,0,0) 100%)'
          }}
        />
        {/* Clean crimson baseline */}
        <div className="absolute bottom-0 inset-x-0 h-[1px] bg-red-500/25 opacity-60" />
      </div>

      {/* Main Content Pane */}
      <div className={`relative z-10 max-w-4xl mx-auto flex flex-col items-center gap-6 md:gap-7 ${reduceMotion ? '' : 'animate-fade-in'}`}>
        {/* Pill Alert badge matching screenshot precisely */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-red-950/25 border border-red-500/20 backdrop-blur-md shadow-lg shadow-red-950/20">
          <span className="relative flex h-2 w-2">
            <span className={`absolute inline-flex h-full w-full rounded-full bg-red-500 opacity-75 ${reduceMotion ? '' : 'animate-ping'}`}></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
          </span>
          <span className="text-[10px] md:text-xs font-mono font-bold uppercase tracking-widest text-red-400">
            BREAKING UPDATE INSIDE
          </span>
        </div>

        {/* Dynamic Display Typography Headline with Pixel-Perfect Spotlight Mask Reveal */}
        <div className="relative flex flex-col gap-1 md:gap-2 select-none">
          {/* Base Layer: Dimmed elegant text */}
          <div className={reduceMotion ? 'opacity-100' : 'opacity-30'}>
            <h2 className={`text-3xl sm:text-5xl md:text-6xl font-black font-sans text-slate-400 tracking-tight leading-[1.1] select-none ${reduceMotion ? 'text-white' : ''}`}>
              Unbiased Stories.
            </h2>
            <h2 className="text-3xl sm:text-5xl md:text-6xl font-black font-sans tracking-tight leading-[1.1] select-none text-slate-600">
              Unfiltered Global News.
            </h2>
          </div>

          {/* Spotlight Layer: Fully vibrant, high-contrast, glowing text revealed by the cursor mask */}
          {!reduceMotion && (
            <div 
              className="absolute inset-0 pointer-events-none select-none"
              style={{
                WebkitMaskImage: 'radial-gradient(circle 180px at var(--mx, -9999px) var(--my, -9999px), rgba(255,255,255,1) 0%, rgba(255,255,255,0.7) 35%, rgba(255,255,255,0) 100%)',
                maskImage: 'radial-gradient(circle 180px at var(--mx, -9999px) var(--my, -9999px), rgba(255,255,255,1) 0%, rgba(255,255,255,0.7) 35%, rgba(255,255,255,0) 100%)'
              }}
            >
              <h2 className="text-3xl sm:text-5xl md:text-6xl font-black font-sans text-white tracking-tight leading-[1.1] select-none drop-shadow-[0_0_15px_rgba(239,68,68,0.35)]">
                Unbiased Stories.
              </h2>
              <h2 className="text-3xl sm:text-5xl md:text-6xl font-black font-sans tracking-tight leading-[1.1] select-none bg-gradient-to-r from-red-500 via-rose-500 to-amber-500 bg-clip-text text-transparent drop-shadow-[0_0_20px_rgba(244,63,94,0.45)]">
                Unfiltered Global News.
              </h2>
            </div>
          )}
        </div>

        {/* Beautiful Subtitle */}
        <p className="max-w-2xl text-slate-400 text-sm md:text-base leading-relaxed font-sans font-normal opacity-90">
          Fast, accurate, and entertaining reporting designed for the modern world. Stay ahead of the pulse with stories that matter.
        </p>

        {/* Quick-Search interactive input embedded beautifully into the hero context */}
        {onSearchInput && (
          <div className="w-full max-w-md mt-2 flex items-center bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-1 focus-within:border-red-500/50 transition-all shadow-inner">
            <input
              type="text"
              placeholder="Search or filter dynamic intelligence coverage..."
              onChange={(e) => onSearchInput(e.target.value)}
              className="flex-1 bg-transparent px-4 py-2.5 text-sm text-white focus:outline-none placeholder-slate-400"
            />
            <div className="bg-red-600 text-white font-mono text-[10.5px] font-bold px-3 py-1.5 rounded-xl uppercase tracking-wider select-none shrink-0 mr-1 shadow-md shadow-red-600/10">
              Live Feed
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
