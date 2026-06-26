import { Zap, Volume2, ArrowRight } from 'lucide-react';
import { Article } from '../types';

interface BreakingTickerProps {
  breakingArticles: Article[];
  onArticleClick: (article: Article) => void;
  reduceMotion?: boolean;
}

export default function BreakingTicker({ breakingArticles, onArticleClick, reduceMotion = false }: BreakingTickerProps) {
  if (!breakingArticles || breakingArticles.length === 0) return null;

  return (
    <div className="bg-red-600 text-white border-y border-red-700 shadow-sm relative overflow-hidden" id="breaking-news-ticker">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center h-10 gap-3">
        {/* Left Badge */}
        <div className="flex items-center gap-1.5 bg-red-800 text-white text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded-md animate-pulse shrink-0 shadow-inner">
          <Zap className="h-3.5 w-3.5 fill-white text-white" />
          <span>BREAKING</span>
        </div>

        {/* Scrolling News Items */}
        <div className="flex-1 overflow-hidden h-full flex items-center relative">
          <div className={`flex gap-12 flex-nowrap whitespace-nowrap py-1 ${reduceMotion ? 'overflow-x-auto max-w-full' : 'animate-scroll hover:pause'}`}>
            {breakingArticles.map((art) => (
              <button
                key={art.id}
                onClick={() => onArticleClick(art)}
                className="flex items-center gap-2 text-sm font-semibold hover:underline text-left cursor-pointer transition"
              >
                <Volume2 className="h-4 w-4 shrink-0 opacity-80" />
                <span className="text-red-100 font-mono text-[11px] uppercase tracking-wider bg-red-800/40 px-1.5 py-0.5 rounded">
                  {art.categoryName || 'World'}
                </span>
                <span className="truncate max-w-[280px] sm:max-w-md lg:max-w-xl">
                  {art.title}
                </span>
                <ArrowRight className="h-3 w-3 inline opacity-70 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>

      <style>{`
        @keyframes scroll {
          0% {
            transform: translateX(10%);
          }
          100% {
            transform: translateX(-100%);
          }
        }
        .animate-scroll {
          animation: scroll 35s linear infinite;
        }
        .hover\\:pause:hover {
          animation-play-state: paused;
        }
      `}</style>
    </div>
  );
}
