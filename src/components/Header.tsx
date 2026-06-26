import React, { useState, useEffect } from 'react';
import { Newspaper, Search, Bookmark, BarChart3, Database, Sparkles, Wifi, User, LogOut, ChevronDown, CheckCircle, Shield, Settings } from 'lucide-react';
import { Category } from '../types';
import NotificationCenter from './NotificationCenter';

interface HeaderProps {
  categories: Category[];
  activeCategory: string | null;
  setActiveCategory: (slug: string | null) => void;
  activeTab: 'home' | 'bookmarks' | 'analytics' | 'ingestion' | 'profile' | 'settings' | 'admin';
  setActiveTab: (tab: 'home' | 'bookmarks' | 'analytics' | 'ingestion' | 'profile' | 'settings' | 'admin') => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  isLoggedIn?: boolean;
  currentUserEmail?: string | null;
  onLogout?: () => void;
  isPortalActive?: boolean;
  setIsPortalActive?: (active: boolean) => void;
  onNotifArticleOpen?: (articleId: string) => void;
}

const ADMIN_EMAIL = (import.meta as any).env?.VITE_ADMIN_EMAIL || 'factflow1819@gmail.com';

export default function Header({
  categories,
  activeCategory,
  setActiveCategory,
  activeTab,
  setActiveTab,
  searchQuery,
  setSearchQuery,
  isLoggedIn,
  currentUserEmail,
  onLogout,
  isPortalActive,
  setIsPortalActive,
  onNotifArticleOpen
}: HeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState(searchQuery);

  // Sync prop changes (e.g., when clearing search externally)
  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  // Debounce search input to avoid heavy API race conditions and lagging
  useEffect(() => {
    const delayDebounceId = setTimeout(() => {
      if (localSearch !== searchQuery) {
        setSearchQuery(localSearch);
        if (localSearch && activeTab !== 'home') {
          setActiveTab('home');
        }
      }
    }, 600);

    return () => clearTimeout(delayDebounceId);
  }, [localSearch]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchQuery(localSearch);
    if (activeTab !== 'home') setActiveTab('home');
  };

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <header className={`sticky top-0 z-50 transition-all duration-300 border-b ${
      scrolled 
        ? 'bg-white/95 backdrop-blur-md shadow-sm border-slate-200' 
        : 'bg-slate-50 border-slate-100'
    }`}>
      {/* Top Brand Banner */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col md:flex-row items-center justify-between gap-4 border-b border-slate-100">
        <div className="flex items-center gap-3 cursor-pointer" onClick={() => { setActiveTab('home'); setActiveCategory(null); }}>
          {/* Custom replica of the user's circular red gradient profile logo */}
          <div className="relative w-12 h-12 rounded-full bg-gradient-to-br from-red-500 via-rose-600 to-rose-950 flex items-center justify-center shadow-lg transition-transform hover:scale-105 duration-300 select-none overflow-hidden shrink-0">
            {/* Glossy overlay effect */}
            <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/5 to-white/20 pointer-events-none" />
            <div className="text-center text-white flex flex-col items-center justify-center scale-[0.68] leading-none font-bold">
              <span className="text-[10px] tracking-wider font-sans font-medium flex items-center gap-0.5 uppercase">
                Beyond<span className="w-1.5 h-1.5 rounded-full bg-white inline-block"></span>
              </span>
              <span className="text-lg font-serif -mt-0.5 tracking-tight">Insight</span>
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-serif font-black tracking-tight text-slate-900 font-serif-headline uppercase flex items-center gap-1">
                Beyond <span className="text-rose-600 font-extrabold">Insight</span>
              </h1>
            </div>
            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
              <span className="bg-rose-600 text-white text-[9px] font-mono font-bold px-2 py-0.5 rounded uppercase tracking-wider shadow-sm shadow-rose-600/10">
                Digital News
              </span>
            </div>
          </div>
        </div>

        {/* Search Bar */}
        <form onSubmit={handleSearchSubmit} className="relative w-full md:max-w-md">
          <button 
            type="submit" 
            className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
          >
            <Search className="h-4 w-4" />
          </button>
          <input
            type="text"
            placeholder="Search news by keywords, sources, tags..."
            value={localSearch}
            onChange={(e) => {
              setLocalSearch(e.target.value);
            }}
            className="w-full pl-9 pr-10 py-2 text-sm bg-white border border-slate-200 rounded-full focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 transition-all shadow-sm"
          />
          {localSearch && (
            <button
              type="button"
              onClick={() => setLocalSearch('')}
              className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 text-xs font-mono font-bold cursor-pointer"
            >
              CLEAR
            </button>
          )}
        </form>

        {/* Action Tabs Navigation & Profile Dropdown */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('home')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-sm rounded-lg transition-all ${
                activeTab === 'home'
                  ? 'bg-slate-900 text-white font-medium shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Sparkles className="h-4 w-4" />
              Feed
            </button>
            
            <button
              onClick={() => setActiveTab('bookmarks')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-sm rounded-lg transition-all ${
                activeTab === 'bookmarks'
                  ? 'bg-slate-900 text-white font-medium shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Bookmark className="h-4 w-4" />
              Bookmarks
            </button>

            <button
              onClick={() => setActiveTab('analytics')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-sm rounded-lg transition-all ${
                activeTab === 'analytics'
                  ? 'bg-slate-900 text-white font-medium shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <BarChart3 className="h-4 w-4" />
              Analytics
            </button>

            <button
              onClick={() => setActiveTab('ingestion')}
              className={`flex items-center gap-2 px-3.5 py-1.5 text-sm rounded-lg transition-all ${
                activeTab === 'ingestion'
                  ? 'bg-slate-900 text-white font-medium shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Database className="h-4 w-4" />
              Engine
            </button>

            {isLoggedIn && currentUserEmail === ADMIN_EMAIL && (
              <button
                onClick={() => setActiveTab('admin')}
                className={`flex items-center gap-2 px-3.5 py-1.5 text-sm rounded-lg transition-all border ${
                  activeTab === 'admin'
                    ? 'bg-red-650 text-white border-red-700 font-medium shadow-sm hover:bg-red-700'
                    : 'text-red-500 bg-red-50/60 border-red-100 hover:bg-red-50'
                }`}
              >
                <Shield className="h-4 w-4" />
                Admin Panel
              </button>
            )}
          </div>

          {/* 🔔 Premium Notification Center Dropdown */}
          {isLoggedIn && (
            <NotificationCenter onArticleOpen={onNotifArticleOpen} />
          )}

          {/* Compact Profile Dropdown */}
          {isLoggedIn && (
            <div className="relative">
              <button
                onClick={() => setDropdownOpen(!dropdownOpen)}
                className="flex items-center gap-1.5 p-1 rounded-full hover:bg-slate-100 transition-all focus:outline-none"
                title={currentUserEmail || 'User profile'}
              >
                {/* Micro avatar circle with user initials */}
                <div className="relative w-8 h-8 rounded-full bg-gradient-to-br from-red-500 via-rose-600 to-rose-950 flex items-center justify-center text-white text-[10px] font-bold tracking-wider shadow-md select-none">
                  {currentUserEmail ? currentUserEmail.charAt(0).toUpperCase() : 'U'}
                  {/* Glowing active session notification dot */}
                  <span className="absolute bottom-0 right-0 block h-2.5 w-2.5 rounded-full ring-2 ring-white bg-emerald-500" />
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-slate-500" />
              </button>

              {/* Floating Dropdown Card */}
              {dropdownOpen && (
                <>
                  {/* Backdrop overlay to handle click-away closing */}
                  <div 
                    className="fixed inset-0 z-40 cursor-default" 
                    onClick={() => setDropdownOpen(false)}
                  />
                  <div className="absolute right-0 mt-2 w-64 bg-slate-900 text-slate-100 rounded-xl border border-slate-800 shadow-2xl py-3 px-4 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                    {/* Header info */}
                    <div className="border-b border-slate-800 pb-2.5 mb-2.5">
                      <div className="flex items-center gap-1.5 text-[10px] font-mono font-semibold text-emerald-400 uppercase tracking-wider">
                        <CheckCircle className="h-3 w-3" />
                        Premium Active
                      </div>
                      <div className="text-xs font-mono text-slate-300 mt-1 truncate" title={currentUserEmail || ''}>
                        {currentUserEmail}
                      </div>
                    </div>

                    {/* Action rows */}
                    <div className="flex flex-col gap-1 text-xs">
                      <button
                        onClick={() => {
                          setDropdownOpen(false);
                          setActiveTab('profile');
                        }}
                        className="w-full text-left flex items-center gap-2 px-2.5 py-2 hover:bg-slate-800 rounded-lg transition-all text-slate-200"
                      >
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        My Profile
                      </button>

                      <button
                        onClick={() => {
                          setDropdownOpen(false);
                          setActiveTab('settings');
                        }}
                        className="w-full text-left flex items-center gap-2 px-2.5 py-2 hover:bg-slate-800 rounded-lg transition-all text-slate-200"
                      >
                        <Settings className="h-3.5 w-3.5 text-slate-400" />
                        Settings
                      </button>

                      <button
                        onClick={() => {
                          setDropdownOpen(false);
                          setIsPortalActive?.(true);
                        }}
                        className="w-full text-left flex items-center gap-2 px-2.5 py-2 hover:bg-slate-800 rounded-lg transition-all text-slate-200"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-rose-400" />
                        Re-enter Hyperspeed Portal
                      </button>

                      <button
                        onClick={() => {
                          setDropdownOpen(false);
                          onLogout?.();
                        }}
                        className="w-full text-left flex items-center gap-2 px-2.5 py-2 hover:bg-red-950/40 text-red-300 rounded-lg transition-all"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        Sign Out Session
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Categories Horizontal Scroller Bar (Only visible on Home/Feed tab) */}
      {activeTab === 'home' && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-4 overflow-x-auto whitespace-nowrap scrollbar-none">
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setActiveCategory(null)}
              className={`px-3 py-1 text-xs font-medium rounded-full transition-all ${
                activeCategory === null
                  ? 'bg-slate-950 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              All News
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setActiveCategory(cat.slug)}
                className={`px-3 py-1 text-xs font-medium rounded-full transition-all ${
                  activeCategory === cat.slug
                    ? 'bg-slate-950 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
          
          <div className="hidden lg:flex items-center gap-1.5 text-xs text-emerald-600 bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-100 animate-pulse font-medium shrink-0">
            <Wifi className="h-3 w-3" />
            Ingestion active (5m)
          </div>
        </div>
      )}
    </header>
  );
}
