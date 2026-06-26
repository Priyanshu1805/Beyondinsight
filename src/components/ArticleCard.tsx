import { Clock, Eye, TrendingUp, AlertTriangle, ArrowRight } from 'lucide-react';
import { Article } from '../types';

interface ArticleCardProps {
  article: Article;
  onClick: () => void;
  featured?: boolean;
  showAiPanel?: boolean;
}

export default function ArticleCard({ article, onClick, featured = false, showAiPanel = true }: ArticleCardProps) {
  // Format dates nicely
  const formatTimeAgo = (dateStr: string) => {
    try {
      const now = new Date();
      const past = new Date(dateStr);
      const diffMs = now.getTime() - past.getTime();
      const diffMins = Math.floor(diffMs / (60 * 1000));
      const diffHours = Math.floor(diffMs / (60 * 60 * 1000));
      const diffDays = Math.floor(diffMs / (24 * 60 * 60 * 1000));

      if (diffMins < 60) {
        return `${Math.max(1, diffMins)}m ago`;
      } else if (diffHours < 24) {
        return `${diffHours}h ago`;
      } else {
        return `${diffDays}d ago`;
      }
    } catch {
      return 'Recent';
    }
  };

  // Get sentiment colors
  const getSentimentColors = (sentiment: string) => {
    switch (sentiment) {
      case 'positive':
        return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'negative':
        return 'bg-rose-50 text-rose-700 border-rose-100';
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  // Get impact score colors
  const getImpactColors = (score: number) => {
    if (score >= 8) return 'bg-amber-50 text-amber-800 border-amber-200 ring-2 ring-amber-100';
    if (score >= 5) return 'bg-blue-50 text-blue-700 border-blue-100';
    return 'bg-slate-50 text-slate-500 border-slate-100';
  };

  if (featured) {
    // Featured Hero Card Layout
    return (
      <div 
        onClick={onClick}
        className="group relative bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl hover:border-slate-300 transition-all duration-300 cursor-pointer flex flex-col lg:flex-row h-full"
        id={`article-card-${article.id}`}
      >
        {/* Cover Image */}
        <div className="relative lg:w-1/2 min-h-[250px] lg:min-h-[400px] overflow-hidden">
          <img
            src={article.coverImage}
            alt={article.title}
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={(e) => {
              e.currentTarget.src = 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&q=80';
              e.currentTarget.onerror = null; // prevent infinite loop
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent lg:hidden" />
          
          {/* Breaking/Trending Badges */}
          <div className="absolute top-4 left-4 flex flex-wrap gap-2">
            {article.isBreaking && (
              <span className="bg-red-600 text-white text-[10px] font-black uppercase tracking-widest px-2.5 py-1 rounded-md shadow-sm">
                BREAKING
              </span>
            )}
            {article.isTrending && (
              <span className="bg-slate-900 text-white text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md shadow-sm flex items-center gap-1">
                <TrendingUp className="h-3 w-3 text-amber-400" />
                TRENDING
              </span>
            )}
          </div>
        </div>

        {/* Content Panel */}
        <div className="flex-1 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            {/* Source & Date */}
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <span className="bg-slate-950 text-slate-100 text-[10px] font-mono uppercase px-2 py-0.5 rounded tracking-wider">
                {article.sourceName}
              </span>
              <span className="text-xs text-slate-500">•</span>
              <span className="bg-slate-100 text-slate-700 text-[10px] font-bold uppercase px-2 py-0.5 rounded tracking-wider">
                {article.categoryName}
              </span>
              <span className="text-xs text-slate-400">•</span>
              <span className="text-xs text-slate-500 flex items-center gap-1 font-medium">
                <Clock className="h-3.5 w-3.5" />
                {formatTimeAgo(article.publishedAt)}
              </span>
            </div>

            {/* Title */}
            <h3 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 group-hover:text-slate-950 leading-tight mb-4 font-serif-headline article-card-title-dynamic">
              {article.title}
            </h3>

            {/* Bullet summary */}
            <p className="text-slate-600 text-sm leading-relaxed mb-6 font-normal article-card-summary-dynamic">
              {article.summary}
            </p>

            {/* AI Tags Array */}
            <div className="flex flex-wrap gap-1.5 mb-6">
              {article.tags.slice(0, 4).map((tag, idx) => (
                <span key={idx} className="bg-slate-50 border border-slate-100 text-slate-500 text-[10px] px-2 py-0.5 rounded-full font-medium">
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          {/* Footnotes Panel */}
          <div className="pt-6 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {/* Sentiment */}
              {showAiPanel && article.aiAnalysis?.sentiment && (
                <span className={`text-[10px] font-bold uppercase border px-2 py-0.5 rounded ${getSentimentColors(article.aiAnalysis.sentiment)}`}>
                  {article.aiAnalysis.sentiment} sentiment
                </span>
              )}
              {/* Impact */}
              {showAiPanel && article.aiAnalysis?.impactScore && (
                <span className={`text-[10px] font-bold uppercase border px-2 py-0.5 rounded flex items-center gap-1 ${getImpactColors(article.aiAnalysis.impactScore)}`}>
                  Impact: {article.aiAnalysis.impactScore}/10
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 text-slate-500 text-xs font-semibold">
              <span className="flex items-center gap-1 bg-slate-50 px-2 py-1 rounded">
                <Eye className="h-4 w-4 text-slate-400" />
                {article.viewsCount}
              </span>
              <span className="text-slate-900 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                Read Full <ArrowRight className="h-4 w-4" />
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Regular Grid Card Layout
  return (
    <div 
      onClick={onClick}
      className="group bg-white border border-slate-200 hover:border-slate-300 rounded-xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer flex flex-col justify-between h-full"
      id={`article-card-${article.id}`}
    >
      {/* Cover Image */}
      <div className="relative h-48 w-full overflow-hidden bg-slate-100">
        <img
          src={article.coverImage}
          alt={article.title}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={(e) => {
            e.currentTarget.src = 'https://images.unsplash.com/photo-1504711434969-e33886168f5c?w=800&q=80';
            e.currentTarget.onerror = null; // prevent infinite loop
          }}
        />
        {/* Absolute overlays */}
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          {article.isBreaking && (
            <span className="bg-red-600 text-white text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded shadow-sm">
              BREAKING
            </span>
          )}
          {article.isTrending && (
            <span className="bg-slate-900 text-white text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded shadow-sm flex items-center gap-0.5">
              <TrendingUp className="h-3 w-3 text-amber-400" />
              HOT
            </span>
          )}
        </div>
        <div className="absolute bottom-3 right-3 bg-slate-900/70 text-slate-100 text-[10px] font-mono px-2 py-0.5 rounded uppercase font-semibold">
          {article.sourceName}
        </div>
      </div>

      {/* Content */}
      <div className="p-5 flex-1 flex flex-col justify-between">
        <div>
          {/* Metadata */}
          <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-medium mb-2 uppercase tracking-wide">
            <span className="font-bold text-slate-800 bg-slate-100 px-1.5 py-0.5 rounded">
              {article.categoryName}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {formatTimeAgo(article.publishedAt)}
            </span>
          </div>

          {/* Headline */}
          <h4 className="text-base font-serif font-bold text-slate-900 leading-tight group-hover:text-slate-950 mb-2 font-serif-headline line-clamp-3 article-card-title-dynamic">
            {article.title}
          </h4>

          {/* Excerpt */}
          <p className="text-slate-500 text-xs leading-relaxed mb-4 line-clamp-2 article-card-summary-dynamic">
            {article.summary}
          </p>
        </div>

        {/* Footnote Stats */}
        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
          {/* Sentiment Badge */}
          {showAiPanel ? (
            article.aiAnalysis?.sentiment ? (
              <span className={`text-[9px] font-bold uppercase border px-1.5 py-0.5 rounded ${getSentimentColors(article.aiAnalysis.sentiment)}`}>
                {article.aiAnalysis.sentiment}
              </span>
            ) : (
              <span className="text-[9px] text-slate-400">Analysis pending</span>
            )
          ) : (
            <span className="text-[9px] text-slate-400">Review complete</span>
          )}

          {/* Views Count */}
          <div className="flex items-center gap-1 text-slate-500 text-[11px] font-medium">
            <Eye className="h-3.5 w-3.5 text-slate-400" />
            <span>{article.viewsCount} views</span>
          </div>
        </div>
      </div>
    </div>
  );
}
