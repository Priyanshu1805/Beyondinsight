import { useState, useEffect } from 'react';
import { Database, RefreshCw, ListFilter, AlertTriangle, CheckCircle, Clock, CheckCircle2, XCircle, Info } from 'lucide-react';
import { IngestionLog } from '../types';

export default function IngestionControl() {
  const [logs, setLogs] = useState<IngestionLog[]>([]);
  const [triggering, setTriggering] = useState(false);
  const [loadingLogs, setLoadingLogs] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [triggerResult, setTriggerResult] = useState<{ success: boolean; articlesAdded: number; durationMs: number } | null>(null);

  const RSS_FEEDS_INFO = [
    { source: 'Indian News & Business', feeds: 12, url: 'Scroll.in, Times of India, NDTV, The Hindu, Express, HT, Mint, Cricbuzz, etc.' },
    { source: 'Global World & Politics', feeds: 10, url: 'BBC, Reuters, Associated Press, NYT, The Guardian, CNN, Politico, Bloomberg, FT' },
    { source: 'Tech & AI Coverage', feeds: 10, url: 'TechCrunch, The Verge, Wired, Engadget, TechRadar, Ars Technica, MIT Review, VentureBeat' },
    { source: 'Sports & Culture', feeds: 10, url: 'ESPN, Sky Sports, Sports Illustrated, FIFA, Variety, Hollywood Reporter, Rolling Stone, Billboard' },
    { source: 'Environment & Health', feeds: 10, url: 'Grist, Inside Climate, NatGeo, Healthline, Medical News Today, New Scientist, Nature, NASA' }
  ];

  // Fetch ingestion logs
  const fetchLogs = async () => {
    try {
      const res = await fetch('/api/ingestion/logs');
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      }
    } catch (err) {
      console.error('Failed to load logs:', err);
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    
    // Set up polling to refresh logs every 15 seconds so background sync logs appear automatically
    const interval = setInterval(fetchLogs, 15000);
    return () => clearInterval(interval);
  }, []);

  // Trigger manual fetch now!
  const handleTriggerIngest = async () => {
    setTriggering(true);
    setTriggerResult(null);
    setStatusMsg('Initializing ingestion channels...');
    
    const steps = [
      'Sending HTTP requests to 15 XML feeds...',
      'Parsing namespace entities and item arrays...',
      'De-duplicating URLs against current database rowsets...',
      'Invoking Gemini 3.5 Flash for categorization...',
      'Formulating key summary bullet points and context...',
      'Saving structural metadata and triggering breaking ticker...'
    ];

    let currentStepIdx = 0;
    const stepInterval = setInterval(() => {
      if (currentStepIdx < steps.length) {
        setStatusMsg(steps[currentStepIdx]);
        currentStepIdx++;
      }
    }, 1500);

    try {
      const res = await fetch('/api/ingestion/trigger', {
        method: 'POST'
      });
      clearInterval(stepInterval);

      if (res.ok) {
        const data = await res.json();
        setTriggerResult({
          success: true,
          articlesAdded: data.articlesAdded,
          durationMs: data.durationMs
        });
        fetchLogs(); // refresh log lists
      } else {
        setTriggerResult({
          success: false,
          articlesAdded: 0,
          durationMs: 0
        });
      }
    } catch (err) {
      clearInterval(stepInterval);
      console.error('Manual ingest error:', err);
      setTriggerResult({
        success: false,
        articlesAdded: 0,
        durationMs: 0
      });
    } finally {
      setTriggering(false);
      setStatusMsg('');
    }
  };

  // Format date
  const formatTime = (isoStr: string) => {
    try {
      const d = new Date(isoStr);
      return d.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + ' ' + d.toLocaleDateString();
    } catch {
      return isoStr;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8" id="ingestion-console">
      {/* Title */}
      <div className="mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-serif font-bold text-slate-900 font-serif-headline flex items-center gap-2">
            Ingestion Control Room
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Force manual RSS updates, inspect feed health metrics, and view background crawler operations logs.
          </p>
        </div>

        {/* Manual Trigger Button */}
        <button
          onClick={handleTriggerIngest}
          disabled={triggering}
          className={`px-5 py-3 rounded-xl font-bold text-sm shadow-md transition-all flex items-center gap-2 cursor-pointer ${
            triggering
              ? 'bg-slate-300 text-slate-600 border border-slate-200 cursor-not-allowed'
              : 'bg-red-600 hover:bg-red-700 text-white hover:shadow-lg'
          }`}
        >
          <RefreshCw className={`h-4.5 w-4.5 ${triggering ? 'animate-spin' : ''}`} />
          {triggering ? 'Ingestion In Progress...' : 'Run Full Ingestion Now'}
        </button>
      </div>

      {/* Triggering loading overlay or result banner */}
      {triggering && (
        <div className="bg-slate-900 text-white rounded-2xl p-6 border border-slate-800 shadow-xl mb-8 animate-pulse flex items-center gap-4">
          <div className="w-10 h-10 border-4 border-indigo-400 border-t-transparent rounded-full animate-spin shrink-0" />
          <div>
            <h4 className="font-bold text-sm text-indigo-300">Executing news sweep across feeds...</h4>
            <p className="text-xs text-slate-300 mt-0.5">{statusMsg}</p>
          </div>
        </div>
      )}

      {triggerResult && (
        <div className={`p-6 rounded-2xl border mb-8 flex items-start gap-3.5 shadow-sm ${
          triggerResult.success
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          {triggerResult.success ? (
            <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <XCircle className="h-6 w-6 text-rose-600 shrink-0 mt-0.5" />
          )}
          <div>
            <h4 className="font-bold text-sm">
              {triggerResult.success ? 'RSS Ingestion Complete!' : 'Ingestion Pipeline Error'}
            </h4>
            <p className="text-xs mt-1 leading-relaxed">
              {triggerResult.success
                ? `Successfully completed query sequence. Processed 52 endpoints in ${Math.round(triggerResult.durationMs / 1000)}s. Added ${triggerResult.articlesAdded} brand new articles matching the search criteria.`
                : 'An error occurred during network handshakes or XML formatting. Some feeds failed to response or return valid payloads. See log table below.'}
            </p>
          </div>
        </div>
      )}

      {/* Grid: Monitored Sources (Left 5 Cols) & logs (Right 7 Cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Monitored Sources List (5 Cols) */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-6 pb-4 border-b border-slate-100">
            <ListFilter className="h-5 w-5 text-slate-900" />
            <h3 className="font-bold text-slate-900 text-base">Active RSS Feed Targets (52)</h3>
          </div>

          <div className="flex flex-col gap-3">
            {RSS_FEEDS_INFO.map((feed, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 border border-slate-100 rounded-lg text-xs hover:border-slate-200 transition">
                <div>
                  <span className="font-bold text-slate-800 block">{feed.source}</span>
                  <span className="text-slate-500 font-mono text-[10px] block mt-0.5">{feed.url}</span>
                </div>
                <div className="text-right">
                  <span className="bg-slate-900 text-white font-semibold text-[10px] px-2 py-0.5 rounded-full block">
                    {feed.feeds} {feed.feeds === 1 ? 'feed' : 'feeds'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-5 p-4 bg-indigo-50 border border-indigo-100 rounded-xl text-xs text-indigo-800 flex gap-2.5 items-start">
            <Info className="h-5 w-5 text-indigo-500 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Every RSS Feed is mapped directly to our database pipeline. Newly detected articles undergo fully automated Gemini AI analyses, where summaries, core bullet takeaways, and historical background are generated instantly.
            </p>
          </div>
        </div>

        {/* Live Crawler Logs (7 Cols) */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm flex flex-col h-full min-h-[480px]">
          <div className="flex items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-red-600" />
              <h3 className="font-bold text-slate-900 text-base">Crawler Transaction History</h3>
            </div>
            
            <span className="text-xs text-slate-400 font-mono uppercase bg-slate-100 px-2 py-0.5 rounded">
              Live updates
            </span>
          </div>

          {loadingLogs ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-2">
              <div className="w-8 h-8 border-3 border-slate-900 border-t-transparent rounded-full animate-spin" />
              <p className="text-xs text-slate-400">Loading transactional logs...</p>
            </div>
          ) : logs.length > 0 ? (
            <div className="flex-1 overflow-y-auto max-h-[500px] flex flex-col gap-3 pr-2">
              {logs.map((log, idx) => (
                <div key={idx} className="p-4 border border-slate-100 rounded-xl bg-slate-50 hover:bg-slate-100/50 transition">
                  <div className="flex items-center justify-between gap-4 mb-2">
                    <span className="font-bold text-xs text-slate-800">{log.feedName}</span>
                    <span className={`text-[9px] font-bold uppercase border px-2 py-0.5 rounded ${
                      log.status === 'success'
                        ? 'bg-emerald-50 border-emerald-100 text-emerald-700'
                        : 'bg-rose-50 border-rose-100 text-rose-700'
                    }`}>
                      {log.status}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 font-medium">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-slate-400" />
                      {formatTime(log.timestamp)}
                    </span>
                    
                    {log.status === 'success' ? (
                      <span className="text-slate-700">
                        Fetched: <strong className="text-slate-900">{log.articlesFetched}</strong> • Added:{' '}
                        <strong className="text-indigo-600">+{log.articlesAdded}</strong>
                      </span>
                    ) : (
                      <span className="text-rose-500 font-semibold truncate max-w-[200px]">
                        {log.error || 'Network connection timeout'}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center py-20 bg-slate-50 rounded-xl border border-dashed border-slate-200">
              <Clock className="h-8 w-8 text-slate-400 mb-2 animate-pulse" />
              <p className="text-slate-500 font-medium text-sm">Waiting for first timer tick...</p>
              <p className="text-xs text-slate-400 mt-1 max-w-xs">
                Click "Run Full Ingestion Now" to trigger immediate crawler execution.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
