import React, { useState, useEffect } from 'react';
import { 
  Shield, Key, Sparkles, LayoutDashboard, Newspaper, 
  MessageSquare, Mail, Server, Send, AlertTriangle, 
  Clock, RefreshCw, Trash2, Check, X, ChevronLeft, 
  ChevronRight, CheckCircle2, Eye, ExternalLink, Filter 
} from 'lucide-react';
import { Article, Category, IngestionLog } from '../types';

interface AdminPanelProps {
  // Props if needed, standard admin page
}

const FEED_CHANNELS = [
  { name: 'Times of India', url: 'https://timesofindia.indiatimes.com/rssfeeds/-2128936835.cms', group: 'India News' },
  { name: 'NDTV News', url: 'https://feeds.feedburner.com/ndtvnews-top-stories', group: 'India News' },
  { name: 'The Hindu', url: 'https://www.thehindu.com/news/national/feeder/default.rss', group: 'India News' },
  { name: 'Scroll.in National', url: 'https://scroll.in/feed', group: 'India News' },
  { name: 'BBC World News', url: 'http://feeds.bbci.co.uk/news/world/rss.xml', group: 'Global World' },
  { name: 'Reuters Global', url: 'https://www.reutersagency.com/feed/', group: 'Global World' },
  { name: 'The Guardian World', url: 'https://www.theguardian.com/world/rss', group: 'Global World' },
  { name: 'Wired Gadget Feed', url: 'https://www.wired.com/feed/rss', group: 'Tech & AI' },
  { name: 'TechCrunch Startups', url: 'https://techcrunch.com/feed/', group: 'Tech & AI' },
  { name: 'The Verge Science', url: 'https://www.theverge.com/rss/index.xml', group: 'Tech & AI' },
  { name: 'ESPN Top Head', url: 'https://www.espn.com/espn/rss/news', group: 'Sports & Culture' },
  { name: 'Sky Sports Latest', url: 'https://www.skysports.com/share/rss/12040', group: 'Sports & Culture' },
  { name: 'NASA Space Mission', url: 'https://www.nasa.gov/rss/dyn/breaking_news.rss', group: 'Environment' },
  { name: 'Grist Climate Change', url: 'https://grist.org/feed/', group: 'Environment' }
];

export default function AdminPanel() {
  const [adminKey, setAdminKey] = useState<string>('');
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>('');
  const [inputKey, setInputKey] = useState<string>('');

  // Tab State
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'articles' | 'comments' | 'subscribers' | 'ingestion' | 'broadcast'>('overview');
  
  // Data states
  const [stats, setStats] = useState<any>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);
  
  // Categories (for mapping / selecting)
  const [categories, setCategories] = useState<Category[]>([]);

  // Articles list states
  const [articles, setArticles] = useState<Article[]>([]);
  const [totalArticlesCount, setTotalArticlesCount] = useState(0);
  const [articlesPage, setArticlesPage] = useState(0);
  const [articlesSearch, setArticlesSearch] = useState('');
  const [articlesCategory, setArticlesCategory] = useState('');
  const [loadingArticles, setLoadingArticles] = useState(false);

  // Comments states
  const [comments, setComments] = useState<any[]>([]);
  const [commentFilter, setCommentFilter] = useState('');
  const [loadingComments, setLoadingComments] = useState(false);

  // Subscribers states
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [loadingSubscribers, setLoadingSubscribers] = useState(false);

  // Ingestion logs states
  const [ingestionLogs, setIngestionLogs] = useState<IngestionLog[]>([]);
  const [triggeringIngest, setTriggeringIngest] = useState(false);
  const [ingestStatus, setIngestStatus] = useState('');
  const [ingestResult, setIngestResult] = useState<any>(null);

  // Broadcast states
  const [bcSubject, setBcSubject] = useState('');
  const [bcBody, setBcBody] = useState('');
  const [bcSending, setBcSending] = useState(false);
  const [bcResult, setBcResult] = useState<string | null>(null);

  // Inline Delete confirmations
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmType, setConfirmType] = useState<'article' | 'comment' | 'subscriber' | null>(null);

  // Success / error inline notices
  const [notice, setNotice] = useState<{ message: string; isError: boolean } | null>(null);

  // Setup Key checking on mount/submit
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputKey.trim()) {
      setAuthError('Admin secret key cannot be empty.');
      return;
    }
    setAuthError('');
    try {
      // Attempt testing authorization against stats api
      const res = await fetch('/api/admin/overview', {
        headers: { 'X-Admin-Key': inputKey.trim() }
      });
      if (res.ok) {
        setAdminKey(inputKey.trim());
        setIsAuthenticated(true);
        // Load default tab
        loadOverviewData(inputKey.trim());
        loadCategories();
      } else {
        setAuthError('Unauthorized: The admin key provided is invalid.');
      }
    } catch (err) {
      setAuthError('Connection failed. Verify server-side execution.');
    }
  };

  // Global helper for fetch wrapper checking 403s
  const adminFetch = async (url: string, options: RequestInit = {}) => {
    const keyToUse = adminKey || inputKey;
    const headers = {
      ...(options.headers || {}),
      'X-Admin-Key': keyToUse,
      'Content-Type': 'application/json'
    };
    try {
      const res = await fetch(url, { ...options, headers });
      if (res.status === 403) {
        // Reset auth state immediately
        setIsAuthenticated(false);
        setAdminKey('');
        setAuthError('Session expired or admin key revoked.');
        throw new Error('Forbidden: Revoked key');
      }
      return res;
    } catch (err) {
      console.error('Admin API Fetch Failure:', err);
      throw err;
    }
  };

  // Toast notification
  const showNotice = (msg: string, isErr: boolean = false) => {
    setNotice({ message: msg, isError: isErr });
    setTimeout(() => {
      setNotice(null);
    }, 2500);
  };

  // Load General Categories
  const loadCategories = async () => {
    try {
      const res = await fetch('/api/categories');
      if (res.ok) {
        const data = await res.json();
        setCategories(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // --- Fetchers for Active Tabs ---

  // Tab 1: Overview
  const loadOverviewData = async (keyArg?: string) => {
    setLoadingOverview(true);
    try {
      const res = await adminFetch('/api/admin/overview');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (err) {
      showNotice('Failed to synchronize admin overview statistics.', true);
    } finally {
      setLoadingOverview(false);
    }
  };

  // Tab 2: Articles Manager (Paginated)
  const loadArticlesData = async () => {
    setLoadingArticles(true);
    try {
      const offset = articlesPage * 20;
      let url = `/api/admin/articles?limit=20&offset=${offset}`;
      if (articlesSearch) url += `&search=${encodeURIComponent(articlesSearch)}`;
      if (articlesCategory) url += `&categorySlug=${encodeURIComponent(articlesCategory)}`;
      
      const res = await adminFetch(url);
      if (res.ok) {
        const data = await res.json();
        setArticles(data.articles);
        setTotalArticlesCount(data.totalCount);
      }
    } catch (err) {
      showNotice('Failed to fetch articles roster.', true);
    } finally {
      setLoadingArticles(false);
    }
  };

  // Tab 3: Comments Manager
  const loadCommentsData = async () => {
    setLoadingComments(true);
    try {
      const res = await adminFetch('/api/admin/comments');
      if (res.ok) {
        const data = await res.json();
        setComments(data);
      }
    } catch (err) {
      showNotice('Failed to download system comments database.', true);
    } finally {
      setLoadingComments(false);
    }
  };

  // Tab 4: Subscribers Manager
  const loadSubscribersData = async () => {
    setLoadingSubscribers(true);
    try {
      const res = await adminFetch('/api/admin/subscribers');
      if (res.ok) {
        const data = await res.json();
        setSubscribers(data);
      }
    } catch (err) {
      showNotice('Failed to download subscribers.', true);
    } finally {
      setLoadingSubscribers(false);
    }
  };

  // Tab 5: Ingestion Control
  const loadIngestionData = async () => {
    try {
      const res = await fetch('/api/ingestion/logs');
      if (res.ok) {
        const data = await res.json();
        setIngestionLogs(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Sync data depending on subtab changes
  useEffect(() => {
    if (!isAuthenticated) return;
    if (activeSubTab === 'overview') loadOverviewData();
    if (activeSubTab === 'articles') loadArticlesData();
    if (activeSubTab === 'comments') loadCommentsData();
    if (activeSubTab === 'subscribers') loadSubscribersData();
    if (activeSubTab === 'ingestion') loadIngestionData();
  }, [activeSubTab, articlesPage, articlesCategory, isAuthenticated]);

  // Debounced Article Search
  useEffect(() => {
    if (!isAuthenticated || activeSubTab !== 'articles') return;
    const delayDebounce = setTimeout(() => {
      setArticlesPage(0);
      loadArticlesData();
    }, 400);
    return () => clearTimeout(delayDebounce);
  }, [articlesSearch]);

  // --- Administrative Mutations ---

  // Toggle breaking / trending / categories
  const handleUpdateArticle = async (id: string, payload: { isBreaking?: boolean; isTrending?: boolean; categoryId?: string; categoryName?: string }) => {
    try {
      const res = await adminFetch(`/api/admin/articles/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        showNotice('Article status patched successfully.');
        // Update local state without full reload
        setArticles(prev => prev.map(a => a.id === id ? { ...a, ...payload } : a));
      } else {
        showNotice('Could not patch article flags.', true);
      }
    } catch (err) {
      showNotice('Network error updating article.', true);
    }
  };

  // Article deletion
  const handleDeleteArticle = async (id: string) => {
    try {
      const res = await adminFetch(`/api/admin/articles/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showNotice('Article wiped from core indexing.');
        setArticles(prev => prev.filter(a => a.id !== id));
        setConfirmDeleteId(null);
      } else {
        showNotice('Failed to execute article wipe.', true);
      }
    } catch (err) {
      showNotice('Network error deleting article.', true);
    }
  };

  // Comment deletion
  const handleDeleteComment = async (id: string) => {
    try {
      const res = await adminFetch(`/api/admin/comments/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showNotice('Comment removed from timeline.');
        setComments(prev => prev.filter(c => c.id !== id));
        setConfirmDeleteId(null);
      } else {
        showNotice('Failed to clear comment.', true);
      }
    } catch (err) {
      showNotice('Network error deleting comment.', true);
    }
  };

  // Subscriber deletion
  const handleDeleteSubscriber = async (id: string) => {
    try {
      const res = await adminFetch(`/api/admin/subscribers/${id}`, { method: 'DELETE' });
      if (res.ok) {
        showNotice('Subscriber index unsubscribed.');
        setSubscribers(prev => prev.filter(s => s.id !== id));
        setConfirmDeleteId(null);
      } else {
        showNotice('Failed to unsubscribe.', true);
      }
    } catch (err) {
      showNotice('Network error unsubscribing.', true);
    }
  };

  // Trigger manual RSS feed ingestion
  const handleTriggerAdminIngest = async () => {
    setTriggeringIngest(true);
    setIngestResult(null);
    setIngestStatus('Connecting to 52 structural RSS endpoints...');

    const messages = [
      'Authenticating connection tunnels...',
      'Reading RSS namespaces and XML trees...',
      'Comparing story payloads for absolute deduplication...',
      'Engaging Gemini 3.5 Flash for high-impact categorization...',
      'Computing sentiment vectors and core takeaways...',
      'Syncing system buffers & writing index parameters...'
    ];

    let count = 0;
    const interval = setInterval(() => {
      if (count < messages.length) {
        setIngestStatus(messages[count]);
        count++;
      }
    }, 1500);

    try {
      // Uses standard ingestion endpoint
      const res = await fetch('/api/ingestion/trigger', {
        method: 'POST'
      });
      clearInterval(interval);
      if (res.ok) {
        const result = await res.json();
        setIngestResult({
          success: true,
          articlesAdded: result.articlesAdded,
          durationMs: result.durationMs
        });
        loadIngestionData();
        showNotice(`Success! Added ${result.articlesAdded} new global articles.`);
      } else {
        setIngestResult({ success: false, articlesAdded: 0, durationMs: 0 });
        showNotice('Ingestion script errored out.', true);
      }
    } catch (err) {
      clearInterval(interval);
      setIngestResult({ success: false, articlesAdded: 0, durationMs: 0 });
      showNotice('Network failure running ingestion.', true);
    } finally {
      setTriggeringIngest(false);
      setIngestStatus('');
    }
  };

  // Trigger Broadcast
  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bcSubject.trim() || !bcBody.trim()) {
      showNotice('Subject and content required for newsletter broadcast.', true);
      return;
    }
    setBcSending(true);
    setBcResult(null);
    try {
      const res = await adminFetch('/api/admin/broadcast', {
        method: 'POST',
        body: JSON.stringify({ subject: bcSubject, body: bcBody })
      });
      if (res.ok) {
        const data = await res.json();
        setBcResult(`✅ Newsletter queued. Scheduled broadcast to ${data.recipientCount} active subscribers.`);
        setBcSubject('');
        setBcBody('');
        showNotice('Newsletter broadcast successfully queued.');
      } else {
        showNotice('Failed to broadcast newsletter.', true);
      }
    } catch (err) {
      showNotice('Network error broadcasting mail.', true);
    } finally {
      setBcSending(false);
    }
  };

  // Helper date formatting
  const getRelativeTime = (dateString: string): string => {
    if (!dateString) return 'Never';
    const now = new Date();
    const past = new Date(dateString);
    const diffMs = now.getTime() - past.getTime();
    if (isNaN(diffMs) || diffMs < 0) return 'Just now';
    const diffMins = Math.floor(diffMs / 60000);
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  // Filtering comments locally
  const filteredCommentsList = comments.filter(c => {
    if (!commentFilter) return true;
    const filter = commentFilter.toLowerCase();
    return (
      c.authorName?.toLowerCase().includes(filter) ||
      c.content?.toLowerCase().includes(filter)
    );
  });

  // --- Password Gate Render ---
  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto px-4 py-24">
        <div className="bg-slate-950 text-white border border-slate-800 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
          {/* subtle radial crimson glowing point */}
          <div className="absolute -top-16 -right-16 w-36 h-36 bg-rose-600/20 blur-[56px] rounded-full" />
          
          <div className="text-center relative z-10">
            <div className="bg-rose-500/10 text-rose-500 border border-rose-500/20 w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-5 shadow-lg">
              <Shield className="h-7 w-7" />
            </div>
            <span className="text-[10px] font-mono font-black text-rose-500 tracking-widest bg-rose-500/10 px-3 py-1 rounded-full uppercase">
              Beyond Insight Administration
            </span>
            <h2 className="text-xl font-bold font-serif-headline tracking-tight mt-4">
              Enter Administrative Crypt
            </h2>
            <p className="text-xs text-slate-400 mt-1 font-sans">Provide the global cryptopass key to inspect dashboard parameters.</p>
          </div>

          <form onSubmit={handleAuthSubmit} className="mt-8 space-y-4 relative z-10">
            <div>
              <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider mb-1">
                Security Administrative Passkey
              </label>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-500">
                  <Key className="h-4 w-4" />
                </span>
                <input
                  type="password"
                  value={inputKey}
                  onChange={(e) => setInputKey(e.target.value)}
                  placeholder="••••••••••••••••"
                  className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-xs font-mono tracking-widest text-white focus:outline-none focus:ring-2 focus:ring-rose-500 focus:border-rose-500 transition-all placeholder:text-slate-700"
                />
              </div>
            </div>

            {authError && (
              <p className="text-[10px] font-mono font-bold text-red-500 bg-red-500/10 border border-red-500/20 p-2.5 rounded-lg flex items-center gap-1.5 uppercase">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                {authError}
              </p>
            )}

            <button
              type="submit"
              className="w-full bg-rose-600 hover:bg-rose-700 text-white py-2.5 rounded-xl text-xs font-mono font-bold uppercase tracking-widest shadow-md transition-all duration-200 cursor-pointer"
            >
              Verify Identity & Decrypt
            </button>
          </form>
        </div>
      </div>
    );
  }

  // --- Main Administration Panel Render ---
  return (
    <div id="admin-dashboard-system" className="max-w-7xl mx-auto px-4 py-8 relative">
      
      {/* Floating administrative notification toast */}
      {notice && (
        <div className={`fixed bottom-6 right-6 px-4 py-3 border rounded-xl shadow-xl flex items-center gap-2.5 text-[10px] font-mono font-bold uppercase tracking-wider z-50 animate-fade-in ${
          notice.isError 
            ? 'bg-rose-950 border-rose-800 text-rose-300' 
            : 'bg-slate-900 border-slate-800 text-white'
        }`}>
          <span className={`w-2 h-2 rounded-full ${notice.isError ? 'bg-red-500' : 'bg-emerald-400'} animate-pulse`} />
          {notice.message}
        </div>
      )}

      {/* Admin header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 pb-4 border-b border-slate-200/80">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-xl sm:text-2xl font-black font-serif-headline tracking-tight text-slate-900 flex items-center gap-2">
              <Shield className="h-6 w-6 text-rose-600" />
              Administrative Command Center
            </h2>
            <span className="bg-rose-600 text-white text-[9px] font-mono font-black px-2.5 py-0.5 rounded-full tracking-widest uppercase animate-pulse">
              ADMIN CONTROL
            </span>
          </div>
          <p className="text-[10px] text-slate-400 font-mono uppercase mt-1">
            Global content parameters, moderation flags, RSS pipelines and broadcasting panels
          </p>
        </div>

        {/* Lock center */}
        <button
          onClick={() => {
            setIsAuthenticated(false);
            setAdminKey('');
            setInputKey('');
          }}
          className="text-[10px] font-mono font-bold text-slate-500 hover:text-rose-600 border border-slate-200 hover:border-rose-200 bg-slate-50 hover:bg-rose-50 px-3.5 py-2 rounded-xl transition duration-150 cursor-pointer"
        >
          Lock Command Center
        </button>
      </div>

      {/* Main Grid structure: Sidebar + Command content */}
      <div className="flex flex-col lg:flex-row gap-8">
        
        {/* Sticky navigation layout */}
        <aside className="w-full lg:w-56 shrink-0 lg:sticky lg:top-24 h-fit bg-slate-100 border border-slate-200/80 p-3 rounded-2xl">
          <nav className="flex flex-row lg:flex-col overflow-x-auto lg:overflow-visible gap-1.5 pb-2 lg:pb-0 scrollbar-hide">
            
            <button
              onClick={() => setActiveSubTab('overview')}
              className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-mono font-bold uppercase rounded-xl transition w-full shrink-0 text-left cursor-pointer ${
                activeSubTab === 'overview'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <LayoutDashboard className="h-4 w-4 shrink-0" />
              Overview
            </button>

            <button
              onClick={() => setActiveSubTab('articles')}
              className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-mono font-bold uppercase rounded-xl transition w-full shrink-0 text-left cursor-pointer ${
                activeSubTab === 'articles'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <Newspaper className="h-4 w-4 shrink-0" />
              Articles Manager
            </button>

            <button
              onClick={() => setActiveSubTab('comments')}
              className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-mono font-bold uppercase rounded-xl transition w-full shrink-0 text-left cursor-pointer ${
                activeSubTab === 'comments'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <MessageSquare className="h-4 w-4 shrink-0" />
              Moderation
            </button>

            <button
              onClick={() => setActiveSubTab('subscribers')}
              className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-mono font-bold uppercase rounded-xl transition w-full shrink-0 text-left cursor-pointer ${
                activeSubTab === 'subscribers'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <Mail className="h-4 w-4 shrink-0" />
              Subscribers
            </button>

            <button
              onClick={() => setActiveSubTab('ingestion')}
              className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-mono font-bold uppercase rounded-xl transition w-full shrink-0 text-left cursor-pointer ${
                activeSubTab === 'ingestion'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <Server className="h-4 w-4 shrink-0" />
              Ingestion Desk
            </button>

            <button
              onClick={() => setActiveSubTab('broadcast')}
              className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-mono font-bold uppercase rounded-xl transition w-full shrink-0 text-left cursor-pointer ${
                activeSubTab === 'broadcast'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
              }`}
            >
              <Send className="h-4 w-4 shrink-0" />
              Broadcaster
            </button>

          </nav>
        </aside>

        {/* Dynamic commands area */}
        <main className="flex-1 min-w-0 space-y-6">
          
          {/* SubTab 1: Overview */}
          {activeSubTab === 'overview' && (
            <div className="space-y-6 animate-fade-in">
              {loadingOverview ? (
                <div className="py-24 flex flex-col items-center justify-center gap-2">
                  <div className="w-8 h-8 border-4 border-slate-900 border-t-transparent rounded-full animate-spin" />
                  <p className="text-xs text-slate-400 font-mono uppercase">Synchronizing platform matrices...</p>
                </div>
              ) : stats ? (
                <>
                  <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
                    
                    <div className="bg-white border border-slate-200 rounded-2xl p-4.5">
                      <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Total Articles</p>
                      <p className="text-xl font-black text-slate-850 mt-1">{stats.totalArticles}</p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-4.5">
                      <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Accumulated Views</p>
                      <p className="text-xl font-black text-slate-850 mt-1">{stats.totalViews}</p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-4.5">
                      <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Discussion Comments</p>
                      <p className="text-xl font-black text-slate-850 mt-1">{stats.totalComments}</p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-4.5">
                      <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Subscribers</p>
                      <p className="text-xl font-black text-slate-850 mt-1">{stats.totalSubscribers}</p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-4.5">
                      <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Failed Feeds (24h)</p>
                      <p className={`text-xl font-black mt-1 ${stats.failedFeedsLast24h > 0 ? 'text-red-500 animate-pulse' : 'text-slate-850'}`}>
                        {stats.failedFeedsLast24h}
                      </p>
                    </div>

                    <div className="bg-white border border-slate-200 rounded-2xl p-4.5">
                      <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Last Ingestion At</p>
                      <p className="text-[11px] font-mono font-bold text-slate-600 mt-1 truncate">
                        {getRelativeTime(stats.lastIngestionAt).toUpperCase()}
                      </p>
                    </div>

                  </div>

                  {/* Recent Ingestion Logs */}
                  <div className="bg-white border border-slate-200 rounded-2xl p-6">
                    <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-4 font-bold">
                      Recent Ingestion Cycles Logs
                    </h3>
                    
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-mono uppercase tracking-widest text-slate-400">
                            <th className="py-2.5 px-4 font-semibold">Feed Channel / Category</th>
                            <th className="py-2.5 px-4 font-semibold">Execution Status</th>
                            <th className="py-2.5 px-4 font-semibold">Articles Added</th>
                            <th className="py-2.5 px-4 font-semibold">Execution Time</th>
                          </tr>
                        </thead>
                        <tbody className="text-xs text-slate-700 divide-y divide-slate-50">
                          {stats.recentIngestionLogs && stats.recentIngestionLogs.length > 0 ? (
                            stats.recentIngestionLogs.map((log: any, idx: number) => (
                              <tr key={idx} className="hover:bg-slate-50">
                                <td className="py-3 px-4 font-medium text-slate-800">
                                  {log.feedUrl ? (
                                    <span className="truncate block max-w-sm font-mono text-[10px] text-slate-500">
                                      {log.feedUrl}
                                    </span>
                                  ) : (
                                    'Manual System sweep'
                                  )}
                                </td>
                                <td className="py-3 px-4">
                                  {log.status === 'success' ? (
                                    <span className="text-emerald-600 font-bold bg-emerald-50 border border-emerald-100 rounded px-2 py-0.5 text-[10px]">SUCCESS ✓</span>
                                  ) : (
                                    <span className="text-red-500 font-bold bg-red-50 border border-red-100 rounded px-2 py-0.5 text-[10px]">FAILED ✗</span>
                                  )}
                                </td>
                                <td className="py-3 px-4 font-mono font-bold">{log.articlesAdded || 0} items</td>
                                <td className="py-3 px-4 text-slate-400 font-mono">{getRelativeTime(log.timestamp)}</td>
                              </tr>
                            ))
                          ) : (
                            <tr>
                              <td colSpan={4} className="text-center py-8 text-slate-400 font-mono">No recent logs recorded.</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              ) : null}
            </div>
          )}

          {/* SubTab 2: Articles Manager */}
          {activeSubTab === 'articles' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-white border border-slate-200 rounded-2xl p-6">
                
                {/* Search & Filter tools */}
                <div className="flex flex-col sm:flex-row gap-3 mb-6">
                  <input
                    type="text"
                    value={articlesSearch}
                    onChange={(e) => setArticlesSearch(e.target.value)}
                    placeholder="Search titles, sources, author coordinates..."
                    className="flex-1 px-4 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                  <select
                    value={articlesCategory}
                    onChange={(e) => {
                      setArticlesPage(0);
                      setArticlesCategory(e.target.value);
                    }}
                    className="px-3 py-2 border border-slate-200 rounded-xl text-xs font-mono font-semibold text-slate-600 uppercase focus:outline-none"
                  >
                    <option value="">ALL CATEGORIES</option>
                    {categories.map(c => (
                      <option key={c.id} value={c.slug}>{c.name.toUpperCase()}</option>
                    ))}
                  </select>
                </div>

                {/* Table list */}
                {loadingArticles ? (
                  <div className="py-24 text-center">
                    <div className="w-8 h-8 border-4 border-slate-900 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    <p className="text-xs text-slate-400 font-mono">RETRIEVING ARTICLES STREAM...</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-mono uppercase tracking-widest text-slate-400">
                          <th className="py-3 px-4 font-semibold">Cover</th>
                          <th className="py-3 px-4 font-semibold">Headline / Source</th>
                          <th className="py-3 px-4 font-semibold">Category ID</th>
                          <th className="py-3 px-4 font-semibold">Breaking</th>
                          <th className="py-3 px-4 font-semibold">Trending</th>
                          <th className="py-3 px-4 font-semibold">Views</th>
                          <th className="py-3 px-4 font-semibold text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="text-xs text-slate-700 divide-y divide-slate-100">
                        {articles.length > 0 ? (
                          articles.map((art) => (
                            <tr key={art.id} className="hover:bg-slate-50/50">
                              <td className="py-3 px-4">
                                <img
                                  src={art.coverImage}
                                  alt=""
                                  referrerPolicy="no-referrer"
                                  className="w-10 h-10 object-cover rounded-lg bg-slate-50 border border-slate-100 shrink-0"
                                />
                              </td>
                              <td className="py-3 px-4 max-w-sm">
                                <h4 className="font-bold text-slate-800 line-clamp-1 leading-snug">{art.title}</h4>
                                <p className="text-[10px] font-mono text-slate-400 uppercase mt-0.5">{art.sourceName} • {art.authorName}</p>
                              </td>
                              <td className="py-3 px-4">
                                <select
                                  value={art.categoryId}
                                  onChange={(e) => {
                                    const selectedId = e.target.value;
                                    const selectedCat = categories.find(c => c.id === selectedId);
                                    if (selectedCat) {
                                      handleUpdateArticle(art.id, { categoryId: selectedId, categoryName: selectedCat.name });
                                    }
                                  }}
                                  className="px-2 py-1 bg-slate-100 border border-slate-200 rounded text-[10px] font-mono uppercase text-slate-600 focus:outline-none"
                                >
                                  {categories.map(c => (
                                    <option key={c.id} value={c.id}>{c.name}</option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-3 px-4">
                                <button
                                  onClick={() => handleUpdateArticle(art.id, { isBreaking: !art.isBreaking })}
                                  className={`w-9 h-5 flex items-center rounded-full p-0.5 transition duration-200 cursor-pointer ${
                                    art.isBreaking ? 'bg-red-500' : 'bg-slate-200'
                                  }`}
                                >
                                  <div className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition duration-200 ${
                                    art.isBreaking ? 'translate-x-4' : 'translate-x-0'
                                  }`} />
                                </button>
                              </td>
                              <td className="py-3 px-4">
                                <button
                                  onClick={() => handleUpdateArticle(art.id, { isTrending: !art.isTrending })}
                                  className={`w-9 h-5 flex items-center rounded-full p-0.5 transition duration-200 cursor-pointer ${
                                    art.isTrending ? 'bg-amber-500' : 'bg-slate-200'
                                  }`}
                                >
                                  <div className={`bg-white w-4 h-4 rounded-full shadow-sm transform transition duration-200 ${
                                    art.isTrending ? 'translate-x-4' : 'translate-x-0'
                                  }`} />
                                </button>
                              </td>
                              <td className="py-3 px-4 font-mono text-[10px] text-slate-500">{art.viewsCount || 0}</td>
                              <td className="py-3 px-4 text-right">
                                {confirmDeleteId === art.id && confirmType === 'article' ? (
                                  <div className="flex gap-1.5 justify-end">
                                    <button
                                      onClick={() => handleDeleteArticle(art.id)}
                                      className="bg-red-600 text-white text-[9px] font-mono px-2 py-1 rounded"
                                    >
                                      Flush
                                    </button>
                                    <button
                                      onClick={() => {
                                        setConfirmDeleteId(null);
                                        setConfirmType(null);
                                      }}
                                      className="bg-slate-200 text-slate-600 text-[9px] font-mono px-2 py-1 rounded"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => {
                                      setConfirmDeleteId(art.id);
                                      setConfirmType('article');
                                    }}
                                    className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-lg transition shrink-0"
                                    title="Wipe Article"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={7} className="text-center py-12 text-slate-400 font-mono">No matching articles available.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Pagination */}
                {totalArticlesCount > 20 && (
                  <div className="flex items-center justify-between mt-6 pt-4 border-t border-slate-100">
                    <button
                      onClick={() => setArticlesPage(prev => Math.max(0, prev - 1))}
                      disabled={articlesPage === 0}
                      className="flex items-center gap-1.5 text-xs font-mono font-bold uppercase text-slate-500 hover:text-slate-800 disabled:opacity-30 disabled:hover:text-slate-500"
                    >
                      <ChevronLeft className="h-4 w-4" />
                      PREV PAGE
                    </button>
                    <span className="text-xs font-mono font-semibold text-slate-400">
                      PAGE {articlesPage + 1} OF {Math.ceil(totalArticlesCount / 20)}
                    </span>
                    <button
                      onClick={() => setArticlesPage(prev => prev + 1)}
                      disabled={(articlesPage + 1) * 20 >= totalArticlesCount}
                      className="flex items-center gap-1.5 text-xs font-mono font-bold uppercase text-slate-500 hover:text-slate-800 disabled:opacity-30 disabled:hover:text-slate-500"
                    >
                      NEXT PAGE
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                )}

              </div>
            </div>
          )}

          {/* SubTab 3: Moderation */}
          {activeSubTab === 'comments' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-white border border-slate-200 rounded-2xl p-6">
                
                {/* Comment search */}
                <div className="mb-6">
                  <input
                    type="text"
                    value={commentFilter}
                    onChange={(e) => setCommentFilter(e.target.value)}
                    placeholder="Search comments by author or keywords..."
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-rose-500"
                  />
                </div>

                {loadingComments ? (
                  <div className="py-24 text-center animate-pulse text-slate-400 font-mono text-xs">
                    DOWNLOADING DISCUSSIONS DATABASE...
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-mono uppercase tracking-widest text-slate-400">
                          <th className="py-3 px-4 font-semibold">Author Coordinate</th>
                          <th className="py-3 px-4 font-semibold">Comment Payload</th>
                          <th className="py-3 px-4 font-semibold">Associated ID</th>
                          <th className="py-3 px-4 font-semibold">Timestamp</th>
                          <th className="py-3 px-4 font-semibold">Likes</th>
                          <th className="py-3 px-4 font-semibold text-right">Moderation Action</th>
                        </tr>
                      </thead>
                      <tbody className="text-xs text-slate-700 divide-y divide-slate-100">
                        {filteredCommentsList.length > 0 ? (
                          filteredCommentsList.map((com) => (
                            <tr key={com.id} className="hover:bg-slate-50/50">
                              <td className="py-3.5 px-4 font-bold text-slate-800">{com.authorName}</td>
                              <td className="py-3.5 px-4 max-w-sm">
                                <p className="text-slate-600 font-sans leading-relaxed break-words">{com.content}</p>
                              </td>
                              <td className="py-3.5 px-4 font-mono text-[10px] text-slate-400">
                                {com.articleTitle ? (
                                  <span className="line-clamp-1 font-sans text-slate-700 font-semibold">{com.articleTitle}</span>
                                ) : (
                                  `art_${com.articleId?.slice(0,8)}...`
                                )}
                              </td>
                              <td className="py-3.5 px-4 text-slate-400 font-mono whitespace-nowrap">{getRelativeTime(com.timestamp)}</td>
                              <td className="py-3.5 px-4 font-mono font-bold text-slate-600">{com.likes || 0}</td>
                              <td className="py-3.5 px-4 text-right">
                                {confirmDeleteId === com.id && confirmType === 'comment' ? (
                                  <div className="flex gap-1.5 justify-end">
                                    <button
                                      onClick={() => handleDeleteComment(com.id)}
                                      className="bg-red-600 text-white text-[9px] font-mono px-2 py-1 rounded"
                                    >
                                      Confirm Delete
                                    </button>
                                    <button
                                      onClick={() => {
                                        setConfirmDeleteId(null);
                                        setConfirmType(null);
                                      }}
                                      className="bg-slate-200 text-slate-600 text-[9px] font-mono px-2 py-1 rounded"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => {
                                      setConfirmDeleteId(com.id);
                                      setConfirmType('comment');
                                    }}
                                    className="p-1.5 hover:bg-red-50 text-slate-400 hover:text-red-500 rounded-lg transition"
                                    title="Mod Delete"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={6} className="text-center py-12 text-slate-400 font-mono">No comments logged in the workspace.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

              </div>
            </div>
          )}

          {/* SubTab 4: Subscribers */}
          {activeSubTab === 'subscribers' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-white border border-slate-200 rounded-2xl p-6">
                
                <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100">
                  <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold">
                    System Subscribers list
                  </h3>
                  <span className="text-xs font-mono font-bold text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded">
                    {subscribers.length} SUBSCRIBERS TOTAL
                  </span>
                </div>

                {loadingSubscribers ? (
                  <div className="py-24 text-center text-slate-400 font-mono text-xs">
                    SYNCING SUBSCRIBERS ROSTER...
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-100 text-[10px] font-mono uppercase tracking-widest text-slate-400">
                          <th className="py-3 px-4 font-semibold">Subscribed Email Address</th>
                          <th className="py-3 px-4 font-semibold">Created Timestamp</th>
                          <th className="py-3 px-4 font-semibold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="text-xs text-slate-700 divide-y divide-slate-100">
                        {subscribers.length > 0 ? (
                          subscribers.map((sub) => (
                            <tr key={sub.id} className="hover:bg-slate-50/50">
                              <td className="py-3.5 px-4 font-bold text-slate-800">{sub.email}</td>
                              <td className="py-3.5 px-4 font-mono text-slate-400">
                                {sub.subscribedAt ? new Date(sub.subscribedAt).toLocaleString() : 'N/A'}
                              </td>
                              <td className="py-3.5 px-4 text-right">
                                {confirmDeleteId === sub.id && confirmType === 'subscriber' ? (
                                  <div className="flex gap-1.5 justify-end">
                                    <button
                                      onClick={() => handleDeleteSubscriber(sub.id)}
                                      className="bg-red-600 text-white text-[9px] font-mono px-2 py-1 rounded"
                                    >
                                      Flush
                                    </button>
                                    <button
                                      onClick={() => {
                                        setConfirmDeleteId(null);
                                        setConfirmType(null);
                                      }}
                                      className="bg-slate-200 text-slate-600 text-[9px] font-mono px-2 py-1 rounded"
                                    >
                                      Cancel
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    onClick={() => {
                                      setConfirmDeleteId(sub.id);
                                      setConfirmType('subscriber');
                                    }}
                                    className="border border-slate-250 hover:border-red-200 hover:bg-red-50 text-slate-500 hover:text-red-500 text-[9px] font-mono px-3 py-1.5 rounded-lg transition"
                                  >
                                    Remove / Unsubscribe
                                  </button>
                                )}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={3} className="text-center py-12 text-slate-400 font-mono">No subscribers stored in backend.</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                )}

              </div>
            </div>
          )}

          {/* SubTab 5: Ingestion Desk */}
          {activeSubTab === 'ingestion' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-white border border-slate-200 rounded-2xl p-6">
                
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">Pipeline Synchronization Control</h3>
                    <p className="text-xs text-slate-400 mt-0.5">Invoke global crawlers to download, translate, summarize and analyze incoming RSS headlines.</p>
                  </div>
                  <button
                    onClick={handleTriggerAdminIngest}
                    disabled={triggeringIngest}
                    className={`px-5 py-2.5 rounded-xl text-xs font-mono font-bold uppercase tracking-wider flex items-center gap-2 transition cursor-pointer shadow ${
                      triggeringIngest
                        ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
                        : 'bg-rose-600 text-white hover:bg-rose-700'
                    }`}
                  >
                    <RefreshCw className={`h-4 w-4 ${triggeringIngest ? 'animate-spin' : ''}`} />
                    {triggeringIngest ? 'RUNNING INTEGRATION SWEEP...' : 'Force Ingestion Now'}
                  </button>
                </div>

                {triggeringIngest && (
                  <div className="mb-6 p-4.5 bg-slate-950 text-white border border-slate-800 rounded-xl flex items-center gap-4 animate-pulse">
                    <div className="w-7 h-7 border-3 border-rose-500 border-t-transparent rounded-full animate-spin shrink-0" />
                    <div>
                      <p className="text-[10px] font-mono text-rose-400 font-bold uppercase tracking-wider">Synchronizer Pipeline Active</p>
                      <p className="text-xs text-slate-300 mt-0.5 font-semibold">{ingestStatus}</p>
                    </div>
                  </div>
                )}

                {ingestResult && (
                  <div className={`p-4.5 rounded-xl border mb-6 flex items-start gap-3.5 ${
                    ingestResult.success 
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-800' 
                      : 'bg-rose-50 border-rose-200 text-rose-800'
                  }`}>
                    <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-xs font-bold">Manual Sweep Sweep Completed</p>
                      <p className="text-[10px] font-mono mt-0.5 uppercase">
                        ADDED {ingestResult.articlesAdded} NEW ARTICLES IN {ingestResult.durationMs} MILLISECONDS
                      </p>
                    </div>
                  </div>
                )}

                <div className="mb-6">
                  <h4 className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold mb-3">
                    52 Integrated Global News Stream Channels
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-80 overflow-y-auto border border-slate-100 p-3 rounded-xl">
                    {FEED_CHANNELS.map((feed, idx) => (
                      <div key={idx} className="bg-slate-50 border border-slate-100 p-3 rounded-xl flex justify-between items-center text-xs">
                        <div>
                          <p className="font-bold text-slate-800">{feed.name}</p>
                          <p className="text-[9px] font-mono text-slate-400 uppercase truncate max-w-xs">{feed.url}</p>
                        </div>
                        <span className="bg-slate-200/80 text-slate-600 text-[8px] font-mono font-bold px-2 py-0.5 rounded uppercase">
                          {feed.group}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold mb-3">
                    Recent Ingestion Logs Streams
                  </h4>
                  <div className="space-y-2 max-h-60 overflow-y-auto p-2 border border-slate-100 rounded-xl font-mono text-[10px]">
                    {ingestionLogs.length > 0 ? (
                      ingestionLogs.map((l, idx) => (
                        <div key={idx} className="flex justify-between items-center p-2.5 bg-slate-50 rounded border-l-2 border-slate-350">
                          <div>
                            <span className="text-slate-400">[{new Date(l.timestamp).toLocaleTimeString()}]</span>
                            <span className="ml-2 font-bold text-slate-700">{l.feedUrl || 'System trigger override'}</span>
                          </div>
                          <span className={`px-2 py-0.5 rounded font-black ${
                            l.status === 'success' 
                              ? 'bg-emerald-100 text-emerald-800' 
                              : 'bg-rose-100 text-rose-800'
                          }`}>
                            {l.status.toUpperCase()} ({l.articlesAdded || 0})
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-center py-6 text-slate-400">No logs found.</p>
                    )}
                  </div>
                </div>

              </div>
            </div>
          )}

          {/* SubTab 6: Broadcaster */}
          {activeSubTab === 'broadcast' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-fade-in">
              
              {/* Form card */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold mb-5 flex items-center gap-1.5">
                  <Send className="h-4 w-4 text-rose-500" />
                  Formulate Premium Newsletter Broadcast
                </h3>

                <form onSubmit={handleSendBroadcast} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Newsletter Email Subject
                    </label>
                    <input
                      type="text"
                      value={bcSubject}
                      onChange={(e) => setBcSubject(e.target.value)}
                      placeholder="e.g. Beyond Insight Special: The Rise of Sovereign AI Clusters"
                      className="w-full px-4.5 py-2.5 border border-slate-200 bg-slate-50 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-rose-500 text-slate-800 font-semibold"
                    />
                  </div>

                  <div>
                    <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase tracking-wider mb-1">
                      Body HTML / Rich Text Markdown
                    </label>
                    <textarea
                      rows={10}
                      value={bcBody}
                      onChange={(e) => setBcBody(e.target.value)}
                      placeholder="Input the newsletter text body here... Linebreaks are parsed into paragraph nodes."
                      className="w-full px-4.5 py-2.5 border border-slate-200 bg-slate-50 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-rose-500 font-mono text-slate-600 leading-relaxed"
                    />
                  </div>

                  {bcResult && (
                    <p className="text-[10px] font-mono font-bold text-emerald-600 bg-emerald-50 border border-emerald-100 p-3 rounded-xl uppercase">
                      {bcResult}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={bcSending}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-mono font-bold uppercase tracking-widest py-3 rounded-xl transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Send className="h-4 w-4" />
                    {bcSending ? 'BROADCASTING DISPATCH...' : 'Disperse to All Subscribers'}
                  </button>
                </form>
              </div>

              {/* Preview card */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col">
                <h3 className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold mb-4">
                  Dispatch Visual Blueprint Preview
                </h3>

                <div className="flex-1 bg-slate-50 border border-slate-100 rounded-xl p-5 overflow-y-auto max-h-[460px] font-sans">
                  <div className="bg-slate-950 text-white p-4.5 rounded-xl text-center mb-6 border border-slate-800">
                    <h2 className="text-lg font-black tracking-tight font-serif-headline">BEYOND INSIGHT</h2>
                    <p className="text-[9px] font-mono text-rose-500 tracking-widest uppercase mt-0.5">Special dispatch intelligence</p>
                  </div>

                  <h3 className="text-sm font-bold text-slate-800 font-serif leading-snug border-b border-slate-200 pb-2.5 mb-3.5">
                    {bcSubject || 'Newsletter Dispatch Subject Title'}
                  </h3>

                  <div className="text-xs text-slate-600 leading-relaxed space-y-3.5 whitespace-pre-wrap">
                    {bcBody || 'Newsletter body mockup content appears dynamically here as you type. Dispatches are compiled into responsive, pixel-perfect layout tables.'}
                  </div>

                  <div className="border-t border-slate-200 mt-8 pt-4 text-center">
                    <p className="text-[9px] text-slate-400 font-mono uppercase">You are receiving this because you subscribed to Beyond Insight.</p>
                    <p className="text-[9px] text-slate-400 font-mono uppercase mt-0.5">Sector 4, Command Center • Unsubscribe here</p>
                  </div>
                </div>
              </div>

            </div>
          )}

        </main>

      </div>

    </div>
  );
}
