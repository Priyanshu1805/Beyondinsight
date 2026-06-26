import React, { useState, useEffect } from 'react';
import { ArrowLeft, Bookmark, Heart, Send, ThumbsUp, Eye, Calendar, Sparkles, Volume2, Globe, Tag, CheckCircle, Share2, Check } from 'lucide-react';
import { Article, Comment } from '../types';

interface ArticleDetailProps {
  articleId: string;
  onBack: () => void;
  userId: string;
  isBookmarked: boolean;
  onToggleBookmark: () => void;
  showAiPanel?: boolean;         // NEW
  fontSize?: number;             // NEW
  readingWidth?: 'compact' | 'normal' | 'wide'; // NEW
  timeFormat?: '12hr' | '24hr'; // NEW
  dateFormat?: 'relative' | 'dd-mm-yyyy' | 'mm-dd-yyyy'; // NEW
}

export default function ArticleDetail({
  articleId,
  onBack,
  userId,
  isBookmarked,
  onToggleBookmark,
  showAiPanel = true,
  fontSize = 16,
  readingWidth = 'normal',
  timeFormat = '12hr',
  dateFormat = 'relative',
}: ArticleDetailProps) {
  const [article, setArticle] = useState<Article | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [loading, setLoading] = useState(true);
  const [newCommentName, setNewCommentName] = useState('');
  const [newCommentText, setNewCommentText] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [hasLikedComments, setHasLikedComments] = useState<Record<string, boolean>>({});
  const [shareCopied, setShareCopied] = useState(false);
  const [commentSuccess, setCommentSuccess] = useState(false);

  // Fetch article detail & comments on load
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        // Fetch article detail (which automatically increments view count on backend!)
        const artRes = await fetch(`/api/articles/${articleId}`);
        if (artRes.ok) {
          const artData = await artRes.json();
          setArticle(artData);
        }

        // Fetch comments
        const commRes = await fetch(`/api/comments?articleId=${articleId}`);
        if (commRes.ok) {
          const commData = await commRes.json();
          setComments(commData);
        }
      } catch (err) {
        console.error('Failed to load article detail:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [articleId]);

  // Submit comment to backend
  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCommentName.trim() || !newCommentText.trim()) return;

    setSubmittingComment(true);
    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          articleId,
          userName: newCommentName.trim(),
          content: newCommentText.trim()
        })
      });

      if (res.ok) {
        const addedComment = await res.json();
        setComments(prev => [addedComment, ...prev]);
        setNewCommentText('');
        // Keep name saved for ease of use
        setCommentSuccess(true);
        setTimeout(() => setCommentSuccess(false), 3000);
      }
    } catch (err) {
      console.error('Failed to post comment:', err);
    } finally {
      setSubmittingComment(false);
    }
  };

  const handleShare = async () => {
    if (!article) return;
    try {
      if (navigator.share) {
        await navigator.share({
          title: article.title,
          url: article.url
        });
      } else {
        await navigator.clipboard.writeText(article.url);
        setShareCopied(true);
        setTimeout(() => setShareCopied(false), 2000);
      }
    } catch (err) {
      // Ignore errors silently
    }
  };

  // Like comment
  const handleLikeComment = async (commentId: string) => {
    if (hasLikedComments[commentId]) return; // prevent multiple likes

    try {
      const res = await fetch(`/api/comments/${commentId}/like`, {
        method: 'POST'
      });

      if (res.ok) {
        const updated = await res.json();
        setComments(prev => prev.map(c => c.id === commentId ? updated : c));
        setHasLikedComments(prev => ({ ...prev, [commentId]: true }));
      }
    } catch (err) {
      console.error('Failed to like comment:', err);
    }
  };

  // Format date
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (dateFormat === 'relative') {
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays < 7) return `${diffDays}d ago`;
    }

    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    if (dateFormat === 'dd-mm-yyyy') return `${day}/${month}/${year}`;
    if (dateFormat === 'mm-dd-yyyy') return `${month}/${day}/${year}`;

    // Fallback relative
    if (diffDays < 30) return `${diffDays}d ago`;
    return `${day}/${month}/${year}`;
  };

  const formatTime = (dateStr?: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    if (timeFormat === '24hr') {
      return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false });
    }
    return date.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 border-4 border-slate-900 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-500 font-medium">Decompressing news contents & generating AI diagnostics...</p>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center">
        <p className="text-red-500 font-bold mb-4">Error: The requested article could not be located.</p>
        <button onClick={onBack} className="bg-slate-900 text-white px-4 py-2 rounded-lg text-sm font-semibold">
          Return to Feed
        </button>
      </div>
    );
  }

  const analysis = article.aiAnalysis;

  const widthClass = {
    compact: 'max-w-3xl',
    normal: 'max-w-5xl',
    wide: 'max-w-7xl',
  }[readingWidth];

  return (
    <div className={`${widthClass} mx-auto px-4 sm:px-6 lg:px-8 py-8`} id={`article-detail-${article.id}`}>
      {/* Back & Controls Bar */}
      <div className="flex items-center justify-between gap-4 mb-8">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-sm text-slate-600 hover:text-slate-900 font-semibold bg-white border border-slate-200 px-3 py-1.5 rounded-lg shadow-sm transition"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Feed
        </button>

        <div className="flex items-center gap-2">
          <button
            onClick={handleShare}
            className={`flex items-center gap-2 text-sm font-semibold border px-3.5 py-1.5 rounded-lg shadow-sm transition ${
              shareCopied
                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            {shareCopied ? (
              <Check className="h-4 w-4 text-emerald-600" />
            ) : (
              <Share2 className="h-4 w-4" />
            )}
            {shareCopied ? 'Copied!' : 'Share'}
          </button>

          <button
            onClick={onToggleBookmark}
            className={`flex items-center gap-2 text-sm font-semibold border px-3.5 py-1.5 rounded-lg shadow-sm transition ${
              isBookmarked
                ? 'bg-amber-50 border-amber-200 text-amber-700'
                : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900'
            }`}
          >
            <Bookmark className={`h-4.5 w-4.5 ${isBookmarked ? 'fill-amber-500 text-amber-600' : ''}`} />
            {isBookmarked ? 'Bookmarked' : 'Save Article'}
          </button>
        </div>
      </div>

      {/* Main Grid Header */}
      <div className="mb-8">
        {/* Badges */}
        <div className="flex flex-wrap items-center gap-2 mb-4">
          <span className="bg-slate-950 text-slate-100 text-xs font-mono px-3 py-0.5 rounded uppercase tracking-wider font-semibold">
            {article.sourceName}
          </span>
          <span className="bg-slate-100 text-slate-800 text-xs font-bold px-3 py-0.5 rounded uppercase tracking-wider">
            {article.categoryName}
          </span>
          <span className="text-slate-400 font-bold">•</span>
          <span className="text-slate-500 text-xs flex items-center gap-1 font-semibold">
            <Eye className="h-4 w-4 text-slate-400" />
            {article.viewsCount} views
          </span>
        </div>

        {/* Headline Title */}
        <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-black text-slate-900 font-serif-headline leading-tight mb-6 article-title-dynamic">
          {article.title}
        </h2>

        {/* Date / Author Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 bg-slate-50 rounded-xl border border-slate-100">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold font-serif shadow-sm">
              {article.authorName.charAt(0)}
            </div>
            <div>
              <p className="text-sm font-bold text-slate-800">{article.authorName}</p>
              <p className="text-xs text-slate-500">Correspondent, News Desk</p>
            </div>
          </div>
          
          <div className="text-xs text-slate-500 flex items-center gap-1.5 font-medium sm:text-right">
            <Calendar className="h-4 w-4 text-slate-400" />
            {formatDate(article.publishedAt)} · {formatTime(article.publishedAt)}
          </div>
        </div>
      </div>

      {/* Editorial Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Side: Article Cover and Body Text (8 Cols) */}
        <div className={showAiPanel ? 'lg:col-span-8 flex flex-col gap-6' : 'lg:col-span-12 flex flex-col gap-6'}>
          {/* Cover photo */}
          <div className="relative rounded-2xl overflow-hidden shadow-sm aspect-video max-h-[420px]">
            <img
              src={article.coverImage}
              alt={article.title}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
              onError={(e) => {
                e.currentTarget.src = 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&q=80';
                e.currentTarget.onerror = null; // prevent infinite loop
              }}
            />
          </div>

          {/* Article Full Body */}
          <article className="prose prose-slate max-w-none article-content-dynamic">
            {article.content.split('\n\n').map((para, idx) => (
              <p key={idx} className="text-slate-800 leading-relaxed mb-4 font-normal" style={{ fontSize: `${fontSize}px` }}>
                {para}
              </p>
            ))}
          </article>
          
          {/* Real Article Disclaimer link */}
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-xs text-slate-500 flex items-center gap-2.5">
            <Globe className="h-5 w-5 text-slate-400 shrink-0" />
            <span>
              This story was retrieved and analyzed live from standard RSS channels. You can read the original publisher’s coverage directly at their source web address:{' '}
              <a href={article.url} target="_blank" rel="noopener noreferrer" className="text-slate-900 underline font-bold hover:text-slate-950">
                {new URL(article.url).hostname}
              </a>
            </span>
          </div>
        </div>

        {/* Right Side: AI Insights Console & Sentiment (4 Cols) */}
        {showAiPanel && (
          <div className="lg:col-span-4 lg:sticky lg:top-28 flex flex-col gap-6">
            {/* AI Console Wrapper */}
            <div className="bg-slate-900 text-slate-100 rounded-2xl p-6 border border-slate-800 shadow-xl relative overflow-hidden" id="ai-insights-panel">
              {/* Glowing Accent */}
              <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
              
              <div className="flex items-center gap-2 mb-4">
                <div className="bg-indigo-500/20 text-indigo-400 p-1.5 rounded-lg">
                  <Sparkles className="h-4 w-4" />
                </div>
                <h3 className="font-bold text-sm uppercase tracking-widest text-indigo-300">AI INSIGHTS ENGINE</h3>
              </div>

              {analysis ? (
                <div className="flex flex-col gap-5">
                  {/* Sentiment Verdict */}
                  <div>
                    <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">Sentiment Assessment</span>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <span className="text-lg font-bold capitalize flex items-center gap-1.5">
                        <span className={`w-2.5 h-2.5 rounded-full ${
                          analysis.sentiment === 'positive' 
                            ? 'bg-emerald-400 animate-pulse' 
                            : analysis.sentiment === 'negative' 
                              ? 'bg-rose-400 animate-pulse' 
                              : 'bg-slate-400'
                        }`} />
                        {analysis.sentiment}
                      </span>
                      <span className="text-xs text-slate-400 bg-slate-800 px-2 py-0.5 rounded uppercase font-semibold">
                        Verified
                      </span>
                    </div>
                  </div>

                  {/* Impact Level Gauge */}
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400">Impact Significance</span>
                      <span className="text-sm font-bold text-indigo-300">{analysis.impactScore}/10</span>
                    </div>
                    <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-1000 ${
                          analysis.impactScore >= 8 
                            ? 'bg-amber-400' 
                            : analysis.impactScore >= 5 
                              ? 'bg-indigo-400' 
                              : 'bg-slate-500'
                        }`}
                        style={{ width: `${analysis.impactScore * 10}%` }}
                      />
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1">
                      {analysis.impactScore >= 8 ? 'Major regional/global event.' : analysis.impactScore >= 5 ? 'Substantial economic or industry event.' : 'Standard operational coverage.'}
                    </p>
                  </div>

                  {/* Executive Takeaways */}
                  <div className="border-t border-slate-800 pt-4">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block mb-2">Executive Summary</span>
                    <ul className="flex flex-col gap-2">
                      {analysis.keyTakeaways.map((takeaway, idx) => (
                        <li key={idx} className="text-xs text-slate-300 flex items-start gap-2 leading-relaxed">
                          <CheckCircle className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{takeaway}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Background Context */}
                  <div className="border-t border-slate-800 pt-4">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block mb-1">Historical Context</span>
                    <p className="text-xs text-slate-300 leading-relaxed italic">
                      "{analysis.backgroundContext}"
                    </p>
                  </div>

                  {/* Keywords Tag Grid */}
                  <div className="border-t border-slate-800 pt-4">
                    <span className="text-[10px] uppercase font-bold tracking-widest text-slate-400 block mb-2">SEO Keywords</span>
                    <div className="flex flex-wrap gap-1.5">
                      {analysis.seoKeywords.map((tag, idx) => (
                        <span key={idx} className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-[9px] px-2 py-0.5 rounded font-mono select-none">
                          #{tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="py-6 text-center">
                  <Volume2 className="h-8 w-8 text-slate-600 mx-auto mb-2 animate-bounce" />
                  <p className="text-xs text-slate-400">AI analysis processing has been queued for this feed item...</p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Comments section (Fully Functional CRUD) */}
      <section className="mt-16 pt-10 border-t border-slate-200" id="comments-section">
        <h3 className="text-2xl font-serif font-bold text-slate-900 font-serif-headline mb-6 flex items-center gap-2">
          Reader Discussion ({comments.length})
        </h3>

        {/* Comment form */}
        <form onSubmit={handleCommentSubmit} className="bg-slate-50 p-6 rounded-2xl border border-slate-100 mb-8">
          <h4 className="text-sm font-bold text-slate-800 mb-4">Post an opinion on this topic</h4>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
            <div className="md:col-span-1">
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Your Name</label>
              <input
                type="text"
                placeholder="eg. ReporterNews"
                required
                value={newCommentName}
                onChange={(e) => setNewCommentName(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-950 shadow-sm"
              />
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-bold text-slate-600 uppercase mb-1">Comment</label>
              <input
                type="text"
                placeholder="Share your perspective on this news item..."
                required
                value={newCommentText}
                onChange={(e) => setNewCommentText(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-slate-950 shadow-sm"
              />
            </div>
          </div>
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={submittingComment || !newCommentName.trim() || !newCommentText.trim()}
              className={`px-5 py-2 text-xs font-bold rounded-lg transition flex items-center gap-1.5 cursor-pointer ${
                commentSuccess
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-950 hover:bg-slate-900 text-white disabled:opacity-50'
              }`}
            >
              {commentSuccess ? (
                <>
                  <CheckCircle className="h-4 w-4 text-white" />
                  Comment Posted!
                </>
              ) : submittingComment ? (
                'Posting...'
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Post Comment
                </>
              )}
            </button>
          </div>
        </form>

        {/* Comments List */}
        {comments.length > 0 ? (
          <div className="flex flex-col gap-4">
            {comments.map((comm) => (
              <div key={comm.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:border-slate-300 transition flex gap-3">
                <div className="h-9 w-9 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center font-bold font-mono text-sm uppercase">
                  {comm.userName.charAt(0)}
                </div>
                
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-4 mb-1">
                    <span className="text-xs font-bold text-slate-900">{comm.userName}</span>
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(comm.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  
                  <p className="text-sm text-slate-700 leading-relaxed mb-3 article-comment-dynamic">
                    {comm.content}
                  </p>
                  
                  {/* Likes / Actions */}
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => handleLikeComment(comm.id)}
                      disabled={hasLikedComments[comm.id]}
                      className={`text-xs flex items-center gap-1.5 px-2.5 py-1 rounded-md border transition ${
                        hasLikedComments[comm.id]
                          ? 'bg-emerald-50 border-emerald-100 text-emerald-700'
                          : 'bg-slate-50 border-slate-100 text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      <span>{comm.likes} Likes</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-10 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50">
            <Volume2 className="h-8 w-8 text-slate-400 mx-auto mb-2" />
            <p className="text-slate-500 font-medium text-sm">No reader comments yet. Be the first to start the discussion!</p>
          </div>
        )}
      </section>
    </div>
  );
}
