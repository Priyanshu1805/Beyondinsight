import React, { useState, useEffect, useCallback } from 'react';
import Header from './components/Header';
import BreakingTicker from './components/BreakingTicker';
import HeroIntro from './components/HeroIntro';
import ArticleCard from './components/ArticleCard';
import ArticleDetail from './components/ArticleDetail';
import StatsDashboard from './components/StatsDashboard';
import IngestionControl from './components/IngestionControl';
import LoginGate from './components/LoginGate';
import UserProfile from './components/UserProfile';
import Settings from './components/Settings';
import AdminPanel from './components/AdminPanel';
import { Article, Category } from './types';
import { Newspaper, Mail, Send, CheckCircle2, AlertCircle, Eye, Flame, Clock, Bookmark, Instagram, Youtube, MapPin, ExternalLink, Share2, Globe, Sparkles } from 'lucide-react';
import { Toast, useToast } from './components/Toast';
import { useSettings } from './hooks/useSettings';
import { useNotificationEngine } from './hooks/useNotificationEngine';

const USER_ID = 'guest_reader_2026';

export default function App() {
  // Session / Gating States
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem('beyondinsight_logged_in') === 'true';
  });
  const [currentUserEmail, setCurrentUserEmail] = useState<string | null>(() => {
    return localStorage.getItem('beyondinsight_user_email');
  });
  const [isPortalActive, setIsPortalActive] = useState<boolean>(false);

  const handleLoginSuccess = (email: string) => {
    localStorage.setItem('beyondinsight_logged_in', 'true');
    localStorage.setItem('beyondinsight_user_email', email);
    setIsLoggedIn(true);
    setCurrentUserEmail(email);
  };

  const handleLogout = () => {
    localStorage.removeItem('beyondinsight_logged_in');
    localStorage.removeItem('beyondinsight_user_email');
    setIsLoggedIn(false);
    setCurrentUserEmail(null);
  };

  const activeUserId = currentUserEmail || USER_ID;

  const { settings, updateSetting } = useSettings();

  // Apply font size setting globally
  useEffect(() => {
    document.documentElement.style.setProperty('--article-font-size', `${settings.fontSize}px`);
  }, [settings.fontSize]);

  // Apply Reduce Motion setting
  useEffect(() => {
    if (settings.reduceMotion) {
      document.documentElement.classList.add('reduce-motion');
    } else {
      document.documentElement.classList.remove('reduce-motion');
    }
  }, [settings.reduceMotion]);

  // Apply Light/Dark/Spatial Theme Canvas setting
  useEffect(() => {
    const handleApplyTheme = () => {
      document.documentElement.classList.remove('dark', 'spatial');
      if (settings.theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else if (settings.theme === 'spatial') {
        document.documentElement.classList.add('spatial');
      }
    };

    handleApplyTheme();
  }, [settings.theme]);

  // Navigation & Filtering States
  const [activeTab, setActiveTab] = useState<'home' | 'bookmarks' | 'analytics' | 'ingestion' | 'profile' | 'settings' | 'admin'>('home');
  const [activeCategory, setActiveCategory] = useState<string | null>(() => {
    const def = localStorage.getItem('bs_default_category');
    return (def && def !== 'all') ? def : null;
  });

  // Synchronize Startup landing category preference with activeCategory instantly
  useEffect(() => {
    const def = settings.defaultCategory;
    setActiveCategory((def && def !== 'all') ? def : null);
  }, [settings.defaultCategory]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const isReading = selectedArticle !== null;

  const trackArticleRead = (article: Article) => {
    if (!settings.trackHistory) return; // Respect privacy setting
    try {
      const history = JSON.parse(localStorage.getItem('beyondinsight_read_history') || '[]');
      const entry = { id: article.id, readAt: new Date().toISOString() };
      const filtered = history.filter((h: any) => h.id !== article.id); // remove duplicate
      const updated = [entry, ...filtered].slice(0, 20); // max 20
      localStorage.setItem('beyondinsight_read_history', JSON.stringify(updated));
      const readCount = JSON.parse(localStorage.getItem('beyondinsight_articles_read') || '[]');
      if (!readCount.includes(article.id)) {
        localStorage.setItem('beyondinsight_articles_read', JSON.stringify([...readCount, article.id]));
      }
    } catch (e) {
      console.error('Error tracking article read:', e);
    }
  };

  const handleSelectArticle = (article: Article | null) => {
    setSelectedArticle(article);
    if (article) {
      trackArticleRead(article);
    }
  };

  // Content/Data States
  const [categories, setCategories] = useState<Category[]>([]);
  const [articles, setArticles] = useState<Article[]>([]);
  const [breakingArticles, setBreakingArticles] = useState<Article[]>([]);
  const [trendingArticles, setTrendingArticles] = useState<Article[]>([]);
  const [bookmarkedArticles, setBookmarkedArticles] = useState<Article[]>([]);
  
  // Pagination & Loading States
  const [loadingArticles, setLoadingArticles] = useState(true);
  const [totalCount, setTotalCount] = useState(0);
  const [limit, setLimit] = useState(() => {
    return Number(localStorage.getItem('bs_articles_per_page')) || 9;
  });
  const [offset, setOffset] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);

  // Sync limit when settings change
  useEffect(() => {
    setLimit(settings.articlesPerPage);
    setOffset(0); // Reset pagination when limit changes
  }, [settings.articlesPerPage]);

  // Newsletter States
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterStatus, setNewsletterStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');

  // Toast System
  const { toasts, dismiss, showToast } = useToast();

  // Combine breaking and trending stories for the premium top-slider
  const liveBigArticles = [
    ...breakingArticles,
    ...trendingArticles.filter(t => !breakingArticles.some(b => b.id === t.id))
  ].slice(0, 8);

  const filterArticleByMutedTopics = useCallback((art: Article) => {
    if (!settings.filteredTopics || settings.filteredTopics.length === 0) return true;
    
    // Check if any filtered/deprioritized topic is associated with the article
    const lowerCategory = art.categoryName?.toLowerCase() || '';
    const lowerTags = (art.tags || []).map(t => t.toLowerCase());
    const lowerTitle = art.title?.toLowerCase() || '';
    const lowerContent = art.content?.toLowerCase() || '';
    const lowerSummary = art.summary?.toLowerCase() || '';

    for (const topic of settings.filteredTopics) {
      const lowerTopic = topic.toLowerCase();
      
      // Direct category slug or name match
      if (lowerCategory === lowerTopic) return false;
      
      // Tag match
      if (lowerTags.includes(lowerTopic)) return false;

      // Special content keyword checks to be extremely accurate
      if (lowerTopic === 'politics') {
        const keywords = ['politics', 'senate', 'election', 'government', 'president', 'democrat', 'republican', 'biden', 'trump', 'lawmaker', 'parliament', 'political'];
        if (keywords.some(kw => lowerTitle.includes(kw) || lowerCategory.includes(kw))) return false;
      }
      if (lowerTopic === 'sports') {
        const keywords = ['sports', 'football', 'soccer', 'basketball', 'olympics', 'fifa', 'cricket', 'nba', 'championship', 'tournament', 'match', 'score', 'stadium', 'athlete'];
        if (keywords.some(kw => lowerTitle.includes(kw) || lowerCategory.includes(kw))) return false;
      }
      if (lowerTopic === 'violence') {
        const keywords = ['violence', 'shooting', 'murder', 'war', 'attack', 'crime', 'robbery', 'bomb', 'assault', 'explosion', 'clash', 'riot', 'militant'];
        if (keywords.some(kw => lowerTitle.includes(kw) || lowerCategory.includes(kw) || lowerSummary.includes(kw))) return false;
      }
      if (lowerTopic === 'celebrity') {
        const keywords = ['celebrity', 'hollywood', 'gossip', 'popstar', 'actor', 'actress', 'influencer', 'premiere', 'red carpet', 'fame', 'singer', 'drama'];
        if (keywords.some(kw => lowerTitle.includes(kw) || lowerCategory.includes(kw))) return false;
      }
      if (lowerTopic === 'finance') {
        const keywords = ['finance', 'stocks', 'economy', 'market', 'nasdaq', 'crypto', 'bitcoin', 'investment', 'inflation', 'gdp', 'fed', 'interest rate', 'banking', 'wall street'];
        if (keywords.some(kw => lowerTitle.includes(kw) || lowerCategory.includes(kw))) return false;
      }

      // Generic fallback title/summary check
      if (lowerTitle.includes(lowerTopic) || lowerSummary.includes(lowerTopic)) {
        return false;
      }
    }
    return true;
  }, [settings.filteredTopics]);

  const filteredArticles = articles.filter(filterArticleByMutedTopics);
  const filteredBreakingArticles = breakingArticles.filter(filterArticleByMutedTopics);
  const filteredTrendingArticles = trendingArticles.filter(filterArticleByMutedTopics);
  const filteredLiveBigArticles = liveBigArticles.filter(filterArticleByMutedTopics);
  const filteredBookmarkedArticles = bookmarkedArticles.filter(filterArticleByMutedTopics);

  // Background Notification Engine coordinator
  useNotificationEngine({
    breakingArticles,
    articles,
    currentUserEmail,
    isLoggedIn,
  });

  // Handle click-through events from notifications to seamlessly navigate and open stories
  useEffect(() => {
    const onOpenArticleFromNotif = (e: CustomEvent) => {
      const article = e.detail;
      if (article) {
        handleSelectArticle(article);
        setActiveTab('home');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    };
    window.addEventListener('beyondinsight-open-article', onOpenArticleFromNotif as EventListener);
    return () => window.removeEventListener('beyondinsight-open-article', onOpenArticleFromNotif as EventListener);
  }, [articles, breakingArticles]);

  // 1. Initial Load: Categories, Breaking News
  useEffect(() => {
    async function loadMeta() {
      try {
        const catRes = await fetch('/api/categories');
        if (catRes.ok) {
          const catData = await catRes.json();
          setCategories(catData);
        }

        // Load breaking ticker news
        const breakingRes = await fetch('/api/articles?isBreaking=true&limit=5');
        if (breakingRes.ok) {
          const breakingData = await breakingRes.json();
          setBreakingArticles(breakingData.articles);
        }
      } catch (err) {
        console.error('Failed to load metadata:', err);
      }
    }
    loadMeta();
  }, [refreshKey]);

  // 2. Load Bookmarks whenever Bookmarks tab is active or bookmarks change
  const fetchBookmarks = async () => {
    try {
      const res = await fetch(`/api/bookmarks/${activeUserId}`);
      if (res.ok) {
        const data = await res.json();
        setBookmarkedArticles(data);
      }
    } catch (err) {
      console.error('Failed to load bookmarks:', err);
    }
  };

  useEffect(() => {
    fetchBookmarks();
  }, [activeTab]);

  // 3. Load Trending Side Panel articles (top read)
  useEffect(() => {
    async function fetchTrending() {
      try {
        const res = await fetch('/api/articles?limit=20&offset=0'); // fetch larger subset before sorting
        if (res.ok) {
          const data = await res.json();
          // Sort client-side by views count to guarantee correct trending rank!
          const sorted = [...data.articles].sort((a, b) => b.viewsCount - a.viewsCount);
          setTrendingArticles(sorted.slice(0, 4));
        }
      } catch (err) {
        console.error('Failed to load trending items:', err);
      }
    }
    fetchTrending();
  }, [refreshKey, selectedArticle]); // refresh trending on reader exit or views change

  // --- AUTOMATIC INFINITE SCROLL LISTENER ---
  useEffect(() => {
    if (isReading || activeTab !== 'home') return;
    
    const handleScroll = () => {
      // Trigger load-more when scrolled within 400px of the bottom of the viewport
      if (
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 400
      ) {
        if (!loadingArticles) {
          // Trigger next pagination batch
          setOffset(prev => prev + limit);
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [loadingArticles, isReading, activeTab, limit]);

  // 4. Fetch Main Feed articles (triggers on search, category change, pagination offset change)
  useEffect(() => {
    async function fetchFeed() {
      setLoadingArticles(true);
      try {
        let url = `/api/articles?limit=${limit}&offset=${offset}`;
        if (activeCategory) {
          url += `&categorySlug=${activeCategory}`;
        }
        if (searchQuery.trim()) {
          url += `&search=${encodeURIComponent(searchQuery)}`;
        }

        const res = await fetch(url);
        if (res.ok) {
          const data = await res.json();
          if (offset === 0) {
            setArticles(data.articles);
          } else {
            setArticles(prev => [...prev, ...data.articles]);
          }
          setTotalCount(data.totalCount);
        }
      } catch (err) {
        console.error('Failed to load articles feed:', err);
      } finally {
        setLoadingArticles(false);
      }
    }
    fetchFeed();
  }, [activeCategory, searchQuery, offset, limit, refreshKey]);

  // Reset pagination offset whenever filters change
  useEffect(() => {
    setOffset(0);
    setSelectedArticle(null); // Return to list view on category change
  }, [activeCategory, searchQuery]);

  // Toggle Bookmark Handler
  const handleToggleBookmark = async (articleId: string) => {
    try {
      const wasBookmarked = checkIsBookmarked(articleId);
      const res = await fetch('/api/bookmarks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: activeUserId,
          articleId
        })
      });

      if (res.ok) {
        await fetchBookmarks(); // Sync bookmark lists
        showToast('success', wasBookmarked ? '📌 Bookmark removed' : '✅ Article saved to bookmarks');
      } else {
        showToast('error', 'Failed to update bookmark');
      }
    } catch (err) {
      console.error('Failed to toggle bookmark:', err);
      showToast('error', 'Failed to update bookmark');
    }
  };

  // Newsletter Form Handler
  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;

    setNewsletterStatus('loading');
    try {
      const res = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: newsletterEmail.trim() })
      });

      if (res.ok) {
        setNewsletterStatus('success');
        setNewsletterEmail('');
        showToast('success', '🎉 Successfully subscribed to newsletter!');
      } else {
        setNewsletterStatus('error');
        showToast('error', 'Subscription failed — check your email');
      }
    } catch {
      setNewsletterStatus('error');
      showToast('error', 'Subscription failed — check your email');
    }
  };

  // Check if specific article is bookmarked
  const checkIsBookmarked = (articleId: string) => {
    return bookmarkedArticles.some(b => b.id === articleId);
  };

  // Trigger load-more pagination
  const handleLoadMore = () => {
    setOffset(prev => prev + limit);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 font-sans flex flex-col justify-between">
      <div>
        {/* Main Header Component */}
        <Header
          categories={categories}
          activeCategory={activeCategory}
          setActiveCategory={setActiveCategory}
          activeTab={activeTab}
          setActiveTab={(tab) => {
            setActiveTab(tab);
            setSelectedArticle(null); // reset reader pane
          }}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          isLoggedIn={isLoggedIn}
          currentUserEmail={currentUserEmail}
          onLogout={handleLogout}
          isPortalActive={isPortalActive}
          setIsPortalActive={setIsPortalActive}
          onNotifArticleOpen={(articleId) => {
            const article = articles.find(a => a.id === articleId)
              || breakingArticles.find(a => a.id === articleId)
              || trendingArticles.find(a => a.id === articleId);
            if (article) {
              handleSelectArticle(article);
              setActiveTab('home');
            } else {
              fetch(`/api/articles/${articleId}`)
                .then(r => {
                  if (r.ok) return r.json();
                  throw new Error('Not found');
                })
                .then(art => {
                  handleSelectArticle(art);
                  setActiveTab('home');
                })
                .catch(err => console.error('Error opening article from notification:', err));
            }
          }}
        />

        {/* Login Gating & Hyperspeed Portal Overlay */}
        <LoginGate
          onLoginSuccess={handleLoginSuccess}
          isLoggedIn={isLoggedIn}
          currentUserEmail={currentUserEmail}
          onLogout={handleLogout}
          isPortalActive={isPortalActive}
          setIsPortalActive={setIsPortalActive}
        />

        {/* Breaking News Ticker (Home page only) */}
        {activeTab === 'home' && !isReading && (
          <BreakingTicker
            breakingArticles={filteredBreakingArticles}
            onArticleClick={(art) => handleSelectArticle(art)}
            reduceMotion={settings.reduceMotion}
          />
        )}

        {/* Dynamic Route Pages */}
        <main className="flex-1 pb-16">
          {/* 1. HOME / FEED TAB */}
          {activeTab === 'home' && (
            isReading ? (
              <ArticleDetail
                articleId={selectedArticle.id}
                onBack={() => {
                  setSelectedArticle(null);
                  setRefreshKey(prev => prev + 1); // trigger refresh counters
                }}
                userId={activeUserId}
                isBookmarked={checkIsBookmarked(selectedArticle.id)}
                onToggleBookmark={() => handleToggleBookmark(selectedArticle.id)}
                showAiPanel={settings.showAiPanel}
                fontSize={settings.fontSize}
                readingWidth={settings.readingWidth}
                timeFormat={settings.timeFormat}
                dateFormat={settings.dateFormat}
              />
            ) : (
              <>
                <HeroIntro onSearchInput={setSearchQuery} reduceMotion={settings.reduceMotion} />
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {/* 1.1 Feed Search/Filtering Status Bar */}
                {(activeCategory || searchQuery) && (
                  <div className="mb-6 bg-white border border-slate-200 px-4 py-3 rounded-xl flex items-center justify-between text-xs font-semibold text-slate-700 shadow-sm">
                    <span className="flex items-center gap-1">
                      <Clock className="h-4 w-4 text-slate-400" />
                      Showing results for: {activeCategory ? `Category [${activeCategory}]` : ''}{' '}
                      {searchQuery ? `Search keyword: "${searchQuery}"` : ''}
                    </span>
                    <button
                      onClick={() => {
                        setActiveCategory(null);
                        setSearchQuery('');
                      }}
                      className="text-red-600 hover:underline cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  </div>
                )}

                {/* 1.15 Live High-Impact News Cards Slider */}
                {filteredLiveBigArticles.length > 0 && !isReading && !searchQuery && !activeCategory && (
                  <div className="mb-10 bg-slate-100/40 border border-slate-200/60 p-5 rounded-3xl shadow-sm">
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2.5">
                        <div className="bg-red-500/10 border border-red-500/20 p-2 rounded-xl text-red-500 animate-pulse">
                          <Flame className="h-4.5 w-4.5 fill-red-500" />
                        </div>
                        <div>
                          <h2 className="text-xs sm:text-sm font-black font-mono text-slate-800 uppercase tracking-widest flex items-center gap-2">
                            LIVE NEWS STREAM
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-[8px] font-bold text-red-600 animate-pulse border border-red-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-ping" />
                              REAL-TIME
                            </span>
                          </h2>
                          <p className="text-[9px] text-slate-400 font-mono mt-0.5">MOST IMPORTANT & DEEPLY INFLUENTIAL TRENDING TOP STORIES</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-[9px] font-mono text-slate-400 font-semibold hidden sm:inline uppercase">SWIPE TO EXPLORE</span>
                        <div className="h-px w-8 bg-slate-200 hidden sm:block" />
                      </div>
                    </div>

                    <div className="relative">
                      {/* Left scroll gradient */}
                      <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-slate-50 to-transparent z-10 pointer-events-none rounded-l-2xl" />
                      
                      <div 
                        id="live-cards-container"
                        className="flex gap-4 overflow-x-auto pb-2 scroll-smooth scrollbar-thin scrollbar-thumb-slate-200 scrollbar-track-transparent snap-x snap-mandatory"
                      >
                        {filteredLiveBigArticles.map((art) => {
                          const isBreaking = art.isBreaking;
                          const impact = art.aiAnalysis?.impactScore || 5;
                          
                          return (
                            <div
                              key={art.id}
                              onClick={() => handleSelectArticle(art)}
                              className="snap-start w-[285px] sm:w-[360px] shrink-0 bg-white border border-slate-200/80 rounded-2xl overflow-hidden shadow-sm hover:shadow-md cursor-pointer group transition-all duration-300 relative flex flex-col h-[260px] hover:border-slate-300"
                            >
                              {/* Background Cover Image with linear gradient overlay */}
                              <div className="relative h-32 w-full overflow-hidden shrink-0 bg-slate-100">
                                <img
                                  src={art.coverImage}
                                  alt={art.title}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover group-hover:scale-105 transition-all duration-500 ease-out"
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/40 to-transparent" />
                                
                                {/* Badges */}
                                <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5 z-10">
                                  {isBreaking ? (
                                    <span className="bg-red-600 text-white text-[8px] font-mono font-bold px-2 py-0.5 rounded-md flex items-center gap-1 shadow-md">
                                      <span className="w-1 h-1 bg-white rounded-full animate-ping" />
                                      BREAKING
                                    </span>
                                  ) : (
                                    <span className="bg-indigo-600 text-white text-[8px] font-mono font-bold px-2 py-0.5 rounded-md flex items-center gap-1 shadow-md">
                                      TRENDING
                                    </span>
                                  )}
                                  <span className="bg-slate-900/80 backdrop-blur-sm text-slate-200 text-[8px] font-mono font-bold px-2 py-0.5 rounded-md border border-slate-700">
                                    {art.categoryName}
                                  </span>
                                </div>

                                {settings.showAiPanel && (
                                  <div className="absolute top-2.5 right-2.5 z-10">
                                    <span className="bg-amber-500 text-slate-950 text-[8px] font-mono font-black px-1.5 py-0.5 rounded shadow-sm flex items-center gap-0.5">
                                      IMPACT: {impact}/10
                                    </span>
                                  </div>
                                )}

                                {/* Source & Publication time bottom overlay on image */}
                                <div className="absolute bottom-2 left-3 right-3 flex justify-between items-center text-[9px] text-white font-mono font-semibold z-10">
                                  <span className="bg-white/10 backdrop-blur-md px-2 py-0.5 rounded-full border border-white/15">
                                    {art.sourceName}
                                  </span>
                                  <span>
                                    {new Date(art.publishedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                  </span>
                                </div>
                              </div>

                              {/* Content area */}
                              <div className="p-3.5 flex-1 flex flex-col justify-between">
                                <div className="min-w-0">
                                  <h3 className="text-xs sm:text-sm font-bold text-slate-800 leading-snug line-clamp-2 group-hover:text-indigo-600 transition-colors article-card-title-dynamic">
                                    {art.title}
                                  </h3>
                                  <p className="text-[10px] sm:text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed article-card-summary-dynamic">
                                    {art.summary}
                                  </p>
                                </div>

                                {/* Bottom analytics insights */}
                                <div className="flex items-center justify-between border-t border-slate-100 pt-2.5 mt-2 text-[9px] font-mono">
                                  <span className="flex items-center gap-1 text-slate-400 font-semibold">
                                    <Eye className="h-3 w-3 text-indigo-500" />
                                    {art.viewsCount || 0} views
                                  </span>
                                  {settings.showAiPanel && (
                                    <span className={`font-bold px-1.5 py-0.5 rounded ${
                                      art.aiAnalysis?.sentiment === 'positive' ? 'bg-emerald-50 text-emerald-600' :
                                      art.aiAnalysis?.sentiment === 'negative' ? 'bg-red-50 text-red-600' :
                                      'bg-slate-100 text-slate-600'
                                    }`}>
                                      {art.aiAnalysis?.sentiment?.toUpperCase() || 'NEUTRAL'}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Right scroll gradient */}
                      <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-slate-50 to-transparent z-10 pointer-events-none rounded-r-2xl" />
                    </div>
                  </div>
                )}

                {/* 1.2 Grid Section */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  
                  {/* Left Column (8 Nodes): Main News Feed */}
                  <div className="lg:col-span-8 flex flex-col gap-8">
                    {loadingArticles && offset === 0 ? (
                      <div className="py-20 flex flex-col items-center justify-center gap-4 text-center">
                        <div className="relative">
                          <div className="w-12 h-12 border-4 border-rose-500/20 rounded-full animate-ping absolute inset-0" />
                          <div className="w-12 h-12 border-4 border-rose-600 border-t-transparent rounded-full animate-spin relative z-10" />
                          <Sparkles className="h-5 w-5 text-rose-500 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 animate-pulse" />
                        </div>
                        <div>
                          <p className="text-xs font-black font-mono text-slate-800 uppercase tracking-widest">
                            {searchQuery ? `GENERATING REAL-TIME INSIGHTS FOR "${searchQuery.toUpperCase()}"` : 'FETCHING REAL-TIME INTELLIGENCE'}
                          </p>
                          <p className="text-[10px] text-slate-400 font-mono mt-1 max-w-sm mx-auto">
                            {searchQuery 
                              ? 'Scouting verified global sources, compiling developments, and executing real-time AI sentiment analysis...' 
                              : 'Re-aligning latest news publication arrays, scanning RSS feeds, and verifying impact scores...'}
                          </p>
                        </div>
                      </div>
                    ) : filteredArticles.length > 0 ? (
                      <>
                        {/* Hero Spotlight Article (Featured item) - only when on page 1 of unfiltered feed */}
                        {!activeCategory && !searchQuery && offset === 0 && (
                          <div className="mb-2">
                            <h2 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-ping" />
                              EDITORIAL SPOTLIGHT
                            </h2>
                            <ArticleCard
                              article={filteredArticles[0]}
                              onClick={() => handleSelectArticle(filteredArticles[0])}
                              featured={true}
                              showAiPanel={settings.showAiPanel}
                            />
                          </div>
                        )}

                        {/* Standard Grid items */}
                        <div>
                          <h2 className="text-xs font-bold font-mono text-slate-400 uppercase tracking-widest mb-4">
                            {!activeCategory && !searchQuery && offset === 0 ? 'LATEST NEWS COVERAGE' : 'MATCHING DEVELOPMENTS'}
                          </h2>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {/* Skip the spotlight article if on first page unfiltered feed */}
                            {filteredArticles
                              .filter((_, idx) => !(!activeCategory && !searchQuery && offset === 0 && idx === 0))
                              .map((art) => (
                                <div key={art.id}>
                                  <ArticleCard
                                    article={art}
                                    onClick={() => handleSelectArticle(art)}
                                    showAiPanel={settings.showAiPanel}
                                  />
                                </div>
                              ))}
                          </div>
                        </div>

                        {/* Load More Trigger */}
                        {filteredArticles.length < totalCount && (
                          <div className="flex justify-center mt-6">
                            <button
                              onClick={handleLoadMore}
                              disabled={loadingArticles}
                              className="px-6 py-2.5 bg-slate-900 text-white font-bold text-xs rounded-full shadow hover:bg-slate-950 hover:shadow-md transition cursor-pointer disabled:opacity-50"
                            >
                              {loadingArticles ? 'Syncing...' : 'LOAD MORE ARTICLES'}
                            </button>
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="py-20 text-center bg-white border border-slate-200 rounded-2xl shadow-sm">
                        <Newspaper className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                        <p className="text-slate-500 font-medium text-sm">No articles match your specified filter parameters.</p>
                        <button
                          onClick={() => {
                            setActiveCategory(null);
                            setSearchQuery('');
                          }}
                          className="text-indigo-600 font-bold text-xs hover:underline mt-2 cursor-pointer"
                        >
                          Clear Filters & View Feed
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Right Column (4 Nodes): Trending Sidebar */}
                  <div className="hidden lg:flex lg:col-span-4 lg:sticky lg:top-28 flex-col gap-8">
                    {/* BEYOND INSIGHT DIGITAL HUB CREATOR CARD (Directly matching user screenshots) */}
                    <div className="bg-gradient-to-b from-slate-950 to-slate-900 text-white border border-slate-800 rounded-3xl p-6 shadow-xl relative overflow-hidden">
                      {/* Subtle red gradient glowing background blob */}
                      <div className="absolute top-0 right-0 w-32 h-32 bg-rose-600/10 rounded-full blur-2xl pointer-events-none" />
                      <div className="absolute bottom-0 left-0 w-32 h-32 bg-rose-950/20 rounded-full blur-2xl pointer-events-none" />
                      
                      <div className="relative z-10 flex flex-col gap-5">
                        {/* Header: Circular Logo + Stats Row */}
                        <div className="flex items-center gap-4">
                          {/* Precise replica of the circular red gradient profile logo */}
                          <div className="relative w-16 h-16 rounded-full bg-gradient-to-br from-red-500 via-rose-600 to-rose-950 flex items-center justify-center shadow-xl select-none shrink-0 border border-white/10">
                            <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/5 to-white/15 pointer-events-none" />
                            <div className="text-center text-white flex flex-col items-center justify-center scale-[0.7] leading-none font-bold">
                              <span className="text-[10px] tracking-wider font-sans font-medium uppercase">Beyond•</span>
                              <span className="text-[16px] font-serif -mt-0.5 tracking-tight">Insight</span>
                            </div>
                          </div>
                          
                          {/* Stats Metrics (Directly derived from the Instagram screenshot) */}
                          <div className="flex-1 grid grid-cols-3 gap-1 text-center">
                            <div>
                              <div className="font-mono text-sm font-bold text-white">447</div>
                              <div className="text-[9px] text-slate-400 font-medium uppercase tracking-wider">Posts</div>
                            </div>
                            <div>
                              <div className="font-mono text-sm font-bold text-rose-400">12.5K</div>
                              <div className="text-[9px] text-slate-400 font-medium uppercase tracking-wider">Readers</div>
                            </div>
                            <div>
                              <div className="font-mono text-sm font-bold text-emerald-400">Live</div>
                              <div className="text-[9px] text-slate-400 font-medium uppercase tracking-wider">Status</div>
                            </div>
                          </div>
                        </div>

                        {/* Channel Information Details */}
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h3 className="font-serif font-bold text-lg text-white font-serif-headline">Beyond Insight</h3>
                            <span className="bg-white/10 text-white border border-white/10 text-[9px] px-2 py-0.5 rounded font-mono uppercase">Verified</span>
                          </div>
                          <p className="text-xs text-rose-400/90 font-medium mt-0.5">News & media website</p>
                          
                          <div className="mt-3 space-y-1.5 text-xs text-slate-300 leading-relaxed border-t border-slate-800/60 pt-3">
                            <p className="font-bold text-white">Beyond Insight | Digital News</p>
                            <p className="flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                              <span>Your daily pulse of global || India 📍</span>
                            </p>
                            <p className="text-rose-300 font-semibold">Tag <span className="underline">#BeyondInsight</span> to get featured!</p>
                            
                            <div className="bg-white/5 border border-white/10 rounded-xl p-3 mt-3 space-y-2">
                              <p className="text-[10px] uppercase font-mono tracking-wider text-slate-400">Direct Inquiries & Collaborations</p>
                              
                              <a href="mailto:beyondinsight1819@gmail.com" className="flex items-center gap-2 hover:text-white transition group text-[11px]">
                                <span className="bg-rose-500/10 text-rose-400 p-1 rounded group-hover:bg-rose-500/20 transition shrink-0">
                                  <Mail className="h-3 w-3" />
                                </span>
                                <span className="truncate">beyondinsight1819@gmail.com</span>
                              </a>

                              <a href="https://www.youtube.com/@BeyondInsight_1819" target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-white transition group text-[11px]">
                                <span className="bg-red-500/10 text-red-400 p-1 rounded group-hover:bg-red-500/20 transition shrink-0">
                                  <Youtube className="h-3 w-3" />
                                </span>
                                <span className="truncate">@BeyondInsight_1819</span>
                              </a>

                              <a href="https://instagram.com/beyondinsight_" target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-white transition group text-[11px]">
                                <span className="bg-pink-500/10 text-pink-400 p-1 rounded group-hover:bg-pink-500/20 transition shrink-0">
                                  <Instagram className="h-3 w-3" />
                                </span>
                                <span className="truncate">@beyondinsight_</span>
                              </a>
                            </div>
                          </div>
                        </div>

                        {/* Interactive Social Portal CTA Buttons */}
                        <div className="grid grid-cols-2 gap-2 mt-2">
                          <a 
                            href="https://www.youtube.com/@BeyondInsight_1819" 
                            target="_blank" 
                            rel="noreferrer" 
                            className="bg-rose-600 hover:bg-rose-700 text-white font-bold py-2.5 px-4 rounded-xl text-center text-xs transition-all shadow-md flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Youtube className="h-3.5 w-3.5" />
                            YouTube
                          </a>
                          <a 
                            href="https://instagram.com/beyondinsight_" 
                            target="_blank" 
                            rel="noreferrer" 
                            className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 px-4 rounded-xl text-center text-xs transition-all border border-slate-700/60 flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Instagram className="h-3.5 w-3.5" />
                            Instagram
                          </a>
                        </div>
                      </div>
                    </div>

                    {/* Trending Sidebar Component */}
                    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                      <h3 className="font-serif font-bold text-slate-900 text-base mb-4 pb-2 border-b border-slate-100 flex items-center gap-1.5 font-serif-headline">
                        <Flame className="h-5 w-5 text-amber-500 fill-amber-500" />
                        Trending Stories
                      </h3>

                      {filteredTrendingArticles.length > 0 ? (
                        <div className="flex flex-col gap-4">
                          {filteredTrendingArticles.map((art, idx) => (
                            <div
                              key={art.id}
                              onClick={() => handleSelectArticle(art)}
                              className="group flex gap-3 cursor-pointer items-start pb-4 border-b border-slate-50 last:border-b-0 last:pb-0"
                            >
                              <span className="font-serif font-bold text-2xl text-slate-300 group-hover:text-slate-900 transition font-serif-headline mt-1 shrink-0">
                                0{idx + 1}
                              </span>
                              <div>
                                <span className="bg-slate-100 text-slate-600 text-[9px] px-1.5 py-0.5 rounded uppercase font-bold tracking-wide">
                                  {art.sourceName}
                                </span>
                                <h4 className="text-sm font-bold text-slate-800 group-hover:text-slate-950 group-hover:underline leading-snug mt-1">
                                  {art.title}
                                </h4>
                                <div className="flex items-center gap-2 mt-1.5 text-[10px] text-slate-400 font-medium">
                                  <span className="flex items-center gap-0.5 font-semibold text-indigo-600">
                                    <Eye className="h-3 w-3" />
                                    {art.viewsCount} views
                                  </span>
                                  <span>•</span>
                                  <span>{art.categoryName}</span>
                                </div>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-400 py-4 text-center">Trending analytics computing...</p>
                      )}
                    </div>

                    {/* Subscription card */}
                    <div className="bg-slate-950 text-slate-100 rounded-2xl p-6 border border-slate-850 shadow-xl relative overflow-hidden">
                      <div className="absolute top-0 right-0 w-24 h-24 bg-red-600/10 rounded-full blur-2xl pointer-events-none" />
                      
                      <div className="flex items-center gap-2 mb-3">
                        <div className="bg-red-600/20 text-red-400 p-1.5 rounded-lg">
                          <Mail className="h-4 w-4" />
                        </div>
                        <h4 className="font-bold text-xs uppercase tracking-widest text-red-300">NEWSLETTER</h4>
                      </div>

                      <h3 className="text-lg font-serif font-bold text-white mb-2 leading-tight">
                        Receive Daily AI-Synthesized Bulletins
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed mb-4">
                        Join our elite subscriber base to receive high-impact summaries directly to your inbox every morning.
                      </p>

                      {newsletterStatus === 'success' ? (
                        <div className="bg-emerald-950/50 border border-emerald-900 p-3.5 rounded-xl flex items-start gap-2 text-xs text-emerald-400">
                          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                          <div>
                            <span className="font-bold block">Successfully Subscribed!</span>
                            <span className="text-[10px] text-emerald-500">Your address is now white-listed in our database.</span>
                          </div>
                        </div>
                      ) : (
                        <form onSubmit={handleNewsletterSubmit} className="flex flex-col gap-2">
                          <input
                            type="email"
                            placeholder="Enter your email address"
                            required
                            value={newsletterEmail}
                            onChange={(e) => {
                              setNewsletterEmail(e.target.value);
                              if (newsletterStatus === 'error') setNewsletterStatus('idle');
                            }}
                            className="w-full bg-slate-900 border border-slate-800 text-slate-100 placeholder-slate-500 text-xs rounded-lg px-3.5 py-2 focus:outline-none focus:ring-1 focus:ring-red-500 focus:border-red-500"
                          />
                          <button
                            type="submit"
                            disabled={newsletterStatus === 'loading'}
                            className="bg-red-600 hover:bg-red-700 text-white font-bold text-xs py-2 rounded-lg transition-all flex items-center justify-center gap-1 shadow cursor-pointer disabled:opacity-50"
                          >
                            <Send className="h-3 w-3" />
                            {newsletterStatus === 'loading' ? 'Joining...' : 'Subscribe Now'}
                          </button>
                        </form>
                      )}

                      {newsletterStatus === 'error' && (
                        <div className="mt-2 text-[10px] text-red-400 flex items-center gap-1.5 font-medium">
                          <AlertCircle className="h-3.5 w-3.5" />
                          Failed to save subscription. Ensure formatting is correct.
                        </div>
                      )}
                    </div>
                  </div>

                </div>
              </div>
              </>
            )
          )}

          {/* 2. MY BOOKMARKS TAB */}
          {activeTab === 'bookmarks' && (
            isReading ? (
              <ArticleDetail
                articleId={selectedArticle.id}
                onBack={() => {
                  setSelectedArticle(null);
                  fetchBookmarks(); // sync bookmark lists
                }}
                userId={activeUserId}
                isBookmarked={checkIsBookmarked(selectedArticle.id)}
                onToggleBookmark={() => handleToggleBookmark(selectedArticle.id)}
                showAiPanel={settings.showAiPanel}
                fontSize={settings.fontSize}
                readingWidth={settings.readingWidth}
                timeFormat={settings.timeFormat}
                dateFormat={settings.dateFormat}
              />
            ) : (
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                <div className="mb-8">
                  <h2 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 font-serif-headline">
                    Saved Bookmarks ({filteredBookmarkedArticles.length})
                  </h2>
                  <p className="text-sm text-slate-500 mt-1">
                    Your reading list is persisted securely in our structural database layers.
                  </p>
                </div>

                {filteredBookmarkedArticles.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredBookmarkedArticles.map((art) => (
                      <div key={art.id}>
                        <ArticleCard
                          article={art}
                          onClick={() => handleSelectArticle(art)}
                          showAiPanel={settings.showAiPanel}
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="py-24 text-center bg-white border border-slate-200 rounded-2xl shadow-sm max-w-xl mx-auto">
                    <Bookmark className="h-10 w-10 text-slate-300 mx-auto mb-2" />
                    <p className="text-slate-500 font-medium text-sm">No bookmarks saved yet.</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Click the "Save Article" button on any news item detail screen to list it here.
                    </p>
                    <button
                      onClick={() => setActiveTab('home')}
                      className="mt-4 bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-slate-950 transition"
                    >
                      Browse News Feed
                    </button>
                  </div>
                )}
              </div>
            )
          )}

          {/* 3. PLATFORM ANALYTICS TAB */}
          {activeTab === 'analytics' && <StatsDashboard />}

          {/* 4. INGESTION ENGINE TAB */}
          {activeTab === 'ingestion' && <IngestionControl />}

          {/* 5. USER PROFILE TAB */}
          {activeTab === 'profile' && isLoggedIn && (
            <UserProfile
              currentUserEmail={currentUserEmail!}
              onLogout={handleLogout}
              onClose={() => setActiveTab('home')}
              onTabChange={setActiveTab}
              onArticleClick={handleSelectArticle}
            />
          )}

          {/* 6. SETTINGS TAB */}
          {activeTab === 'settings' && (
            <Settings
              currentUserEmail={currentUserEmail}
              settings={settings}
              updateSetting={updateSetting}
              onClose={() => setActiveTab('home')}
              onClearAllData={() => {
                // Clear all bs_ keys
                Object.keys(localStorage)
                  .filter(k => k.startsWith('bs_'))
                  .forEach(k => localStorage.removeItem(k));
                // Reload page to reset all states
                window.location.reload();
              }}
              onArticleClick={handleSelectArticle}
            />
          )}

          {/* 7. ADMIN PANEL TAB */}
          {activeTab === 'admin' && (
            <AdminPanel />
          )}
        </main>
      </div>

      {/* Footer Branding Line */}
      <footer className="bg-slate-900 text-slate-400 py-8 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs">
          <div className="flex items-center gap-2">
            {/* Custom Beyond Insight circular logo replica */}
            <div className="relative w-7 h-7 rounded-full bg-gradient-to-br from-red-500 to-rose-950 flex items-center justify-center shadow-lg pointer-events-none select-none">
              <div className="text-center text-white flex flex-col items-center justify-center scale-[0.5] leading-none font-bold">
                <span className="text-[5px] tracking-wider uppercase font-sans">Beyond•</span>
                <span className="text-[8px] font-serif -mt-0.5 tracking-tight">Insight</span>
              </div>
            </div>
            <span className="font-serif font-semibold text-white font-serif-headline tracking-wide uppercase">BEYOND INSIGHT DIGITAL MEDIA</span>
          </div>
          <p>© 2026 Beyond Insight. All rights reserved. Data ingested live from digital RSS news pipelines.</p>
        </div>
      </footer>

      {/* Floating Toast notification stack */}
      <Toast toasts={toasts} onDismiss={dismiss} />
    </div>
  );
}
