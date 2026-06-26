import { useState, useEffect } from 'react';
import { BarChart3, Eye, Newspaper, MessageSquare, Mail, Award, CheckCircle2, TrendingUp } from 'lucide-react';
import { NewsPlatformStats } from '../types';

export default function StatsDashboard() {
  const [stats, setStats] = useState<NewsPlatformStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const res = await fetch('/api/stats');
        if (res.ok) {
          const data = await res.json();
          setStats(data);
        }
      } catch (err) {
        console.error('Failed to load stats:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 flex flex-col items-center justify-center gap-4">
        <div className="w-12 h-12 border-4 border-slate-900 border-t-transparent rounded-full animate-spin" />
        <p className="text-slate-500 font-medium">Aggregating article views, categories, and database distributions...</p>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <p className="text-red-500 font-bold mb-2">Error: Failed to fetch real-time analytics.</p>
      </div>
    );
  }

  // Calculate percentages
  const maxCategoryCount = Math.max(...(Object.values(stats.categoryCounts) as number[]), 1);
  const maxSourceCount = Math.max(...(Object.values(stats.sourceCounts) as number[]), 1);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" id="stats-dashboard">
      {/* Header Title */}
      <div className="mb-8">
        <h2 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 font-serif-headline">
          Platform Analytics
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          Real-time metrics, active subscriber counts, and database content distribution indices.
        </p>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-10">
        {/* Total Articles */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Total Articles</span>
            <span className="text-3xl font-bold text-slate-900 font-serif-headline">{stats.totalArticles}</span>
          </div>
          <div className="bg-slate-900 text-white p-3 rounded-lg shadow-sm">
            <Newspaper className="h-6 w-6" />
          </div>
        </div>

        {/* Total Views */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Aggregated Views</span>
            <span className="text-3xl font-bold text-slate-900 font-serif-headline">{stats.totalViews}</span>
          </div>
          <div className="bg-indigo-600 text-white p-3 rounded-lg shadow-sm">
            <Eye className="h-6 w-6" />
          </div>
        </div>

        {/* Total Comments */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Reader Comments</span>
            <span className="text-3xl font-bold text-slate-900 font-serif-headline">{stats.totalComments}</span>
          </div>
          <div className="bg-emerald-600 text-white p-3 rounded-lg shadow-sm">
            <MessageSquare className="h-6 w-6" />
          </div>
        </div>

        {/* Subscribers */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">Subscribers</span>
            <span className="text-3xl font-bold text-slate-900 font-serif-headline">{stats.totalSubscribers}</span>
          </div>
          <div className="bg-amber-600 text-white p-3 rounded-lg shadow-sm">
            <Mail className="h-6 w-6" />
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-10">
        {/* Category Distribution Chart Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-6 pb-4 border-b border-slate-100">
            <Award className="h-5 w-5 text-slate-900" />
            <h3 className="font-bold text-slate-900 text-base">Category Distribution</h3>
          </div>

          <div className="flex flex-col gap-4">
            {Object.entries(stats.categoryCounts).map(([catName, count]) => {
              const pct = Math.round(((count as number) / maxCategoryCount) * 100);
              return (
                <div key={catName}>
                  <div className="flex justify-between items-center mb-1 text-xs font-semibold text-slate-700">
                    <span>{catName}</span>
                    <span className="font-mono text-slate-500">{count} {count === 1 ? 'article' : 'articles'}</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-slate-900 h-full rounded-full transition-all duration-750"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Source Allocation Chart Card */}
        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-6 pb-4 border-b border-slate-100">
            <CheckCircle2 className="h-5 w-5 text-indigo-600" />
            <h3 className="font-bold text-slate-900 text-base">News Source Feed Counts</h3>
          </div>

          <div className="flex flex-col gap-4">
            {Object.entries(stats.sourceCounts).map(([srcName, count]) => {
              const pct = Math.round(((count as number) / maxSourceCount) * 100);
              return (
                <div key={srcName}>
                  <div className="flex justify-between items-center mb-1 text-xs font-semibold text-slate-700">
                    <span>{srcName}</span>
                    <span className="font-mono text-slate-500">{count} {count === 1 ? 'item' : 'items'}</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2.5 rounded-full overflow-hidden">
                    <div 
                      className="bg-indigo-600 h-full rounded-full transition-all duration-750"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Quality Standards Panel */}
      <div className="bg-slate-50 p-6 rounded-2xl border border-slate-200 flex flex-col md:flex-row items-start md:items-center gap-4 justify-between">
        <div>
          <h4 className="font-serif font-bold text-slate-900 flex items-center gap-1.5 font-serif-headline">
            <TrendingUp className="h-5 w-5 text-indigo-600" />
            Dynamic Editorial Algorithms
          </h4>
          <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
            Trending stories are computed algorithmically based on active client page hits and impact scores. High impact articles (impact score of 8 or above) published within the last 24 hours are automatically fast-tracked to the breaking news ticker.
          </p>
        </div>
        <div className="bg-white px-4 py-2 border border-slate-200 rounded-lg shadow-sm text-xs text-slate-700 font-mono text-center self-stretch md:self-auto flex items-center justify-center">
          Active Database Size: {stats.totalArticles} Node Rows
        </div>
      </div>
    </div>
  );
}
