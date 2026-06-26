import React, { useState, useEffect } from 'react';
import { 
  Bell, Palette, Layers, Globe, ShieldAlert, Info, 
  ArrowLeft, Check, Moon, Sun, Monitor, AlertCircle,
  Clock, ChevronDown, ChevronUp, Trash2, Bookmark 
} from 'lucide-react';
import { Category } from '../types';
import { AppSettings } from '../hooks/useSettings';
import { requestNotificationPermission } from '../utils/notifications';

interface SettingsProps {
  currentUserEmail: string | null;
  settings: AppSettings;
  updateSetting: <K extends keyof AppSettings>(key: K, value: AppSettings[K]) => void;
  onClose: () => void;
  onClearAllData: () => void;
  onArticleClick?: (article: any) => void; // Added for timeline item click-through
}

type SettingsSection = 'notifications' | 'appearance' | 'feed' | 'language' | 'privacy' | 'history' | 'about';

export default function Settings({
  currentUserEmail,
  settings,
  updateSetting,
  onClose,
  onClearAllData,
  onArticleClick,
}: SettingsProps) {
  const [activeSection, setActiveSection] = useState<SettingsSection>('notifications');
  const [categories, setCategories] = useState<Category[]>([]);
  const [saveToast, setSaveToast] = useState<string | null>(null);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearSuccess, setClearSuccess] = useState(false);

  // Reading history details inside Settings
  const [readHistoryArticles, setReadHistoryArticles] = useState<{ article: any; readAt: string }[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [showClearHistoryConfirm, setShowClearHistoryConfirm] = useState(false);

  // Fetch categories on load for default category dropdown
  useEffect(() => {
    fetch('/api/categories')
      .then(res => res.json())
      .then(data => setCategories(data))
      .catch(err => console.error('Error fetching categories in settings:', err));
  }, []);

  // Load full reading history details on active tab change to 'history'
  useEffect(() => {
    if (activeSection !== 'history') return;

    async function loadHistory() {
      setHistoryLoading(true);
      try {
        const historyLog: { id: string; readAt: string }[] = JSON.parse(
          localStorage.getItem('beyondinsight_read_history') || '[]'
        );

        if (historyLog.length === 0) {
          setReadHistoryArticles([]);
          return;
        }

        const fetchPromises = historyLog.map(async (item) => {
          try {
            const artRes = await fetch(`/api/articles/${item.id}`);
            if (artRes.ok) {
              const artData = await artRes.json();
              return { article: artData, readAt: item.readAt };
            }
          } catch (e) {
            console.error(`Error fetching history article ${item.id}:`, e);
          }
          return null;
        });

        const fetchedHistory = await Promise.all(fetchPromises);
        setReadHistoryArticles(
          fetchedHistory.filter((item): item is { article: any; readAt: string } => item !== null)
        );
      } catch (err) {
        console.error('Failed to load history inside settings:', err);
      } finally {
        setHistoryLoading(false);
      }
    }

    loadHistory();
  }, [activeSection]);

  const handleClearHistoryLog = () => {
    localStorage.removeItem('beyondinsight_read_history');
    setReadHistoryArticles([]);
    setShowClearHistoryConfirm(false);
  };

  const getRelativeTime = (dateString: string): string => {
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

  // Helper to trigger save feedback toast
  const triggerSaveToast = (settingName: string) => {
    setSaveToast(`Saved preference: ${settingName}`);
    const timer = setTimeout(() => {
      setSaveToast(null);
    }, 1500);
    return () => clearTimeout(timer);
  };

  // Safe wrapping state updater that also triggers the save feedback toast
  const handleUpdate = <K extends keyof AppSettings>(key: K, value: AppSettings[K], displayName: string) => {
    updateSetting(key, value);
    triggerSaveToast(displayName);
  };

  // Connect notification toggles to browser permissions request
  const handleNotifToggle = async (key: 'notifBreaking' | 'notifTrending' | 'notifNewsletter' | 'notifComments', val: boolean, displayName: string) => {
    if (val) {
      const granted = await requestNotificationPermission();
      if (!granted) {
        alert('Please enable desktop notification permissions in your browser preferences to receive real-time updates.');
      }
    }
    handleUpdate(key, val, displayName);
  };

  // Toggle topics inside multi-select content filter
  const toggleTopicFilter = (topic: string) => {
    let updated = [...settings.filteredTopics];
    if (updated.includes(topic)) {
      updated = updated.filter(t => t !== topic);
    } else {
      updated.push(topic);
    }
    handleUpdate('filteredTopics', updated, 'Content Filters');
  };

  // Trigger cache purge
  const triggerClearAll = () => {
    setClearSuccess(true);
    setShowClearConfirm(false);
    setTimeout(() => {
      setClearSuccess(false);
      onClearAllData();
    }, 1500);
  };

  // Custom Toggle Button UI component
  const ToggleSwitch = ({ checked, onChange, label, desc }: { checked: boolean; onChange: (val: boolean) => void; label: string; desc?: string }) => (
    <div className="flex items-center justify-between gap-4 py-3 border-b border-slate-100 last:border-none">
      <div className="flex-1">
        <p className="text-sm font-bold text-slate-800">{label}</p>
        {desc && <p className="text-[10px] text-slate-400 font-mono mt-0.5 uppercase">{desc}</p>}
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`w-11 h-6 flex items-center rounded-full p-0.5 transition duration-300 focus:outline-none cursor-pointer ${
          checked ? 'bg-red-600' : 'bg-slate-200'
        }`}
      >
        <div
          className={`bg-white w-5 h-5 rounded-full shadow-md transform transition duration-300 ${
            checked ? 'translate-x-5' : 'translate-x-0'
          }`}
        />
      </button>
    </div>
  );

  return (
    <div id="settings-section" className="max-w-5xl mx-auto px-4 py-8 relative">
      
      {/* Floating Save Notification Toast */}
      {saveToast && (
        <div className="fixed bottom-6 right-6 bg-slate-900 border border-slate-800 text-white text-[10px] font-mono font-bold uppercase tracking-widest px-4 py-3 rounded-xl shadow-xl flex items-center gap-2 animate-fade-in z-50">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          {saveToast}
        </div>
      )}

      {/* Header Row */}
      <div className="flex items-center justify-between mb-8 pb-4 border-b border-slate-100">
        <div>
          <button 
            onClick={onClose}
            className="flex items-center gap-2 text-xs font-mono font-bold text-slate-500 hover:text-slate-900 uppercase tracking-wider bg-slate-100 hover:bg-slate-200/80 px-3.5 py-2 rounded-xl transition duration-200 cursor-pointer mb-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Reader
          </button>
          <h2 className="text-xl sm:text-2xl font-black font-serif-headline tracking-tight text-slate-900">
            System Preferences
          </h2>
          <p className="text-[10px] text-slate-400 font-mono mt-1">TAILOR CORRUPTLESS INTELLIGENCE FEED, THEMES AND PRIVACY METRICS</p>
        </div>
      </div>

      {/* Main Grid: Sidebar + Content */}
      <div className="flex flex-col md:flex-row gap-8">
        
        {/* Sticky Left Sidebar Navigation */}
        <aside className="w-full md:w-56 shrink-0 md:sticky md:top-24 h-fit bg-slate-50/50 border border-slate-200/80 p-3 rounded-2xl">
          <nav className="flex flex-row md:flex-col overflow-x-auto md:overflow-visible gap-1.5 pb-2 md:pb-0 scrollbar-hide">
            
            <button
              onClick={() => setActiveSection('notifications')}
              className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-mono font-bold uppercase rounded-xl transition w-full shrink-0 text-left cursor-pointer ${
                activeSection === 'notifications'
                  ? 'bg-rose-50 text-rose-700 border border-rose-100'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Bell className="h-4 w-4 shrink-0" />
              Notifications
            </button>

            <button
              onClick={() => setActiveSection('appearance')}
              className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-mono font-bold uppercase rounded-xl transition w-full shrink-0 text-left cursor-pointer ${
                activeSection === 'appearance'
                  ? 'bg-rose-50 text-rose-700 border border-rose-100'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Palette className="h-4 w-4 shrink-0" />
              Appearance
            </button>

            <button
              onClick={() => setActiveSection('feed')}
              className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-mono font-bold uppercase rounded-xl transition w-full shrink-0 text-left cursor-pointer ${
                activeSection === 'feed'
                  ? 'bg-rose-50 text-rose-700 border border-rose-100'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Layers className="h-4 w-4 shrink-0" />
              Feed Setup
            </button>

            <button
              onClick={() => setActiveSection('language')}
              className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-mono font-bold uppercase rounded-xl transition w-full shrink-0 text-left cursor-pointer ${
                activeSection === 'language'
                  ? 'bg-rose-50 text-rose-700 border border-rose-100'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Globe className="h-4 w-4 shrink-0" />
              Region / Format
            </button>

            <button
              onClick={() => setActiveSection('privacy')}
              className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-mono font-bold uppercase rounded-xl transition w-full shrink-0 text-left cursor-pointer ${
                activeSection === 'privacy'
                  ? 'bg-rose-50 text-rose-700 border border-rose-100'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <ShieldAlert className="h-4 w-4 shrink-0" />
              Privacy Gate
            </button>

            <button
              onClick={() => setActiveSection('history')}
              className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-mono font-bold uppercase rounded-xl transition w-full shrink-0 text-left cursor-pointer ${
                activeSection === 'history'
                  ? 'bg-rose-50 text-rose-700 border border-rose-100'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Clock className="h-4 w-4 shrink-0" />
              Reading History
            </button>

            <button
              onClick={() => setActiveSection('about')}
              className={`flex items-center gap-2.5 px-4 py-2.5 text-xs font-mono font-bold uppercase rounded-xl transition w-full shrink-0 text-left cursor-pointer ${
                activeSection === 'about'
                  ? 'bg-rose-50 text-rose-700 border border-rose-100'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Info className="h-4 w-4 shrink-0" />
              About Portal
            </button>

          </nav>
        </aside>

        {/* Preferences Panels */}
        <main className="flex-1 min-w-0 space-y-6">
          
          {/* Section 1: Notifications */}
          {activeSection === 'notifications' && (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm animate-fade-in">
              <div className="mb-6">
                <h3 className="text-base font-bold text-slate-900">Notification Channels</h3>
                <p className="text-xs text-slate-400 mt-0.5">Control when and how Beyond Insight delivers real-time information digests.</p>
              </div>

              <div className="space-y-2">
                <ToggleSwitch
                  checked={settings.notifBreaking}
                  onChange={(val) => handleNotifToggle('notifBreaking', val, 'Breaking Alerts')}
                  label="Breaking News Flash Alerts"
                  desc="GET IMMEDIATE POPUP NOTIFICATIONS WHEN AN HISTORIC IMPACT STORY IS PUBLISHED"
                />
                <ToggleSwitch
                  checked={settings.notifTrending}
                  onChange={(val) => handleNotifToggle('notifTrending', val, 'Trending Digests')}
                  label="Daily Trending Stories Digest"
                  desc="A CONCISE NOON SUMMARY OF THE MOST POPULAR READS WORLDWIDE"
                />
                <ToggleSwitch
                  checked={settings.notifNewsletter}
                  onChange={(val) => handleNotifToggle('notifNewsletter', val, 'Newsletter Subscription')}
                  label="Morning Bulletin Subscription"
                  desc="DAILY AI-CURATED INTEL DELIVERED DIRECTLY TO YOUR VERIFIED INBOX"
                />
                <ToggleSwitch
                  checked={settings.notifComments}
                  onChange={(val) => handleNotifToggle('notifComments', val, 'Comment Replies')}
                  label="Comment Thread Interaction Alert"
                  desc="GET NOTIFIED THE MOMENT A READER OR MODERATOR REPLIES TO YOUR COMMENT"
                />
              </div>
            </div>
          )}

          {/* Section 2: Appearance */}
          {activeSection === 'appearance' && (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm animate-fade-in space-y-6">
              
              {/* Theme Selector */}
              <div>
                <h4 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-3 font-bold">Portal Aesthetic Canvas</h4>
                <div className="grid grid-cols-3 gap-3">
                  <button
                    onClick={() => handleUpdate('theme', 'light', 'Light Theme')}
                    className={`flex flex-col items-center gap-2 p-4 border rounded-xl transition duration-200 cursor-pointer ${
                      settings.theme === 'light'
                        ? 'border-rose-600 bg-rose-50/20 text-rose-700 font-bold shadow-sm'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-500'
                    }`}
                  >
                    <Sun className="h-5 w-5" />
                    <span className="text-[10px] font-mono uppercase tracking-wide">Light</span>
                  </button>

                  <button
                    onClick={() => handleUpdate('theme', 'dark', 'Dark Theme')}
                    className={`flex flex-col items-center gap-2 p-4 border rounded-xl transition duration-200 cursor-pointer ${
                      settings.theme === 'dark'
                        ? 'border-rose-600 bg-rose-50/20 text-rose-700 font-bold shadow-sm'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-500'
                    }`}
                  >
                    <Moon className="h-5 w-5" />
                    <span className="text-[10px] font-mono uppercase tracking-wide">Dark</span>
                  </button>

                  <button
                    onClick={() => handleUpdate('theme', 'spatial', 'Spatial Theme')}
                    className={`flex flex-col items-center gap-2 p-4 border rounded-xl transition duration-200 cursor-pointer ${
                      settings.theme === 'spatial'
                        ? 'border-indigo-600 bg-indigo-50/20 text-indigo-700 font-bold shadow-sm'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-500'
                    }`}
                  >
                    <Layers className="h-5 w-5" />
                    <span className="text-[10px] font-mono uppercase tracking-wide">Spatial</span>
                  </button>
                </div>
              </div>

              {/* Slider Font Size */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold">Article Readout Font Size</h4>
                  <span className="text-xs font-mono font-bold text-rose-600 bg-rose-50 px-2.5 py-0.5 rounded">{settings.fontSize}px</span>
                </div>
                <input
                  type="range"
                  min={14}
                  max={24}
                  step={1}
                  value={settings.fontSize}
                  onChange={(e) => handleUpdate('fontSize', Number(e.target.value), 'Article Font Size')}
                  className="w-full accent-rose-600 cursor-pointer"
                />
                <div className="mt-3 p-4 bg-slate-50 rounded-xl border border-slate-100">
                  <p className="text-[9px] font-mono text-slate-400 uppercase tracking-wider mb-1.5">Aesthetic preview container:</p>
                  <p 
                    className="text-slate-700 leading-relaxed font-serif animate-fade-in" 
                    style={{ fontSize: `${settings.fontSize}px` }}
                  >
                    This is how your investigative journalism content will be formatted inside the main reading view. Adjust font sizes to match comfortable screen viewing.
                  </p>
                </div>
              </div>

              {/* Reading view widths */}
              <div>
                <h4 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-3 font-bold">Reader Column Geometry</h4>
                <div className="grid grid-cols-3 gap-2.5">
                  {(['compact', 'normal', 'wide'] as const).map((w) => (
                    <button
                      key={w}
                      onClick={() => handleUpdate('readingWidth', w, 'Reader Column Width')}
                      className={`px-3 py-2 text-[10px] font-mono font-bold uppercase border rounded-xl transition duration-200 cursor-pointer ${
                        settings.readingWidth === w
                          ? 'border-rose-600 bg-rose-50/20 text-rose-700 font-bold shadow-sm'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-500'
                      }`}
                    >
                      {w === 'compact' ? 'Compact (720px)' : w === 'normal' ? 'Normal (860px)' : 'Wide (1024px)'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Animation controls */}
              <div className="pt-2 border-t border-slate-100">
                <ToggleSwitch
                  checked={settings.reduceMotion}
                  onChange={(val) => handleUpdate('reduceMotion', val, 'Reduce Motion')}
                  label="Reduce Motion / Disable Intro"
                  desc="DEACTIVATE THE GLOWING SPOTLIGHT EFFECTS, FADE ANIMATIONS, AND LIVE SCROLL TICKERS"
                />
              </div>

            </div>
          )}

          {/* Section 3: Feed Preferences */}
          {activeSection === 'feed' && (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm animate-fade-in space-y-6">
              
              {/* Default category select */}
              <div>
                <h4 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-2 font-bold">Startup landing field</h4>
                <p className="text-[10px] text-slate-400 font-mono uppercase mb-3">Which news sector opens automatically on app launch</p>
                <select
                  value={settings.defaultCategory}
                  onChange={(e) => handleUpdate('defaultCategory', e.target.value, 'Landing Field')}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 text-xs font-mono font-bold uppercase tracking-wider text-slate-700"
                >
                  <option value="all">ALL STORIES / STREAM</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.slug}>{cat.name.toUpperCase()}</option>
                  ))}
                </select>
              </div>

              {/* Show AI Analysis panel toggle */}
              <div className="pt-2 border-t border-slate-100">
                <ToggleSwitch
                  checked={settings.showAiPanel}
                  onChange={(val) => handleUpdate('showAiPanel', val, 'AI Insights Panel')}
                  label="Display AI Analysis Intelligence Panel"
                  desc="SHOW OR HIDE THE GEMINI INTELLIGENCE REPORT COVERING SENTIMENT, CORE ANALYSIS AND BACKGROUND IMPLICATIONS"
                />
              </div>

              {/* Content Filters */}
              <div className="pt-4 border-t border-slate-100">
                <h4 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-1.5 font-bold">Topics To Deprioritize</h4>
                <p className="text-[10px] text-slate-400 font-mono uppercase mb-4">Select sectors you wish to filter out or mute from active layouts</p>
                
                <div className="flex flex-wrap gap-2">
                  {['Violence', 'Politics', 'Sports', 'Celebrity', 'Finance'].map((topic) => {
                    const isMuted = settings.filteredTopics.includes(topic);
                    return (
                      <button
                        key={topic}
                        onClick={() => toggleTopicFilter(topic)}
                        className={`px-3 py-1.5 text-[10px] font-mono font-bold uppercase rounded-xl border transition-all duration-200 cursor-pointer ${
                          isMuted
                            ? 'bg-red-50 text-red-600 border-red-200 line-through scale-98 opacity-80'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        {isMuted ? 'Muted: ' : ''}{topic}
                      </button>
                    );
                  })}
                </div>
              </div>

            </div>
          )}

          {/* Section 4: Language & Region */}
          {activeSection === 'language' && (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm animate-fade-in space-y-6">
              
              {/* Display Language dropdown */}
              <div>
                <h4 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-2 font-bold">Application Interface Language</h4>
                <select
                  disabled
                  value="en"
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500 text-xs font-mono font-bold uppercase tracking-wider text-slate-400 cursor-not-allowed"
                >
                  <option value="en">ENGLISH (US / DEFAULT)</option>
                </select>
                <span className="text-[9px] text-slate-400 font-mono mt-1 uppercase block">ADDITIONAL LOCALIZATION STREAMS ARE CURRENTLY UNDER ANALYSIS</span>
              </div>

              {/* Time Format */}
              <div>
                <h4 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-3 font-bold">Chronology Clock Format</h4>
                <div className="grid grid-cols-2 gap-3">
                  {(['12hr', '24hr'] as const).map((f) => (
                    <button
                      key={f}
                      onClick={() => handleUpdate('timeFormat', f, 'Clock Format')}
                      className={`px-4 py-3 text-xs font-mono font-bold uppercase border rounded-xl transition duration-200 cursor-pointer ${
                        settings.timeFormat === f
                          ? 'border-rose-600 bg-rose-50/20 text-rose-700 font-bold'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-500'
                      }`}
                    >
                      {f === '12hr' ? '12-Hour (11:59 PM)' : '24-Hour (23:59)'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Date format layout */}
              <div>
                <h4 className="text-xs font-mono uppercase tracking-widest text-slate-400 mb-3 font-bold">Story Timestamp Format</h4>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { key: 'relative', label: 'RELATIVE (e.g. "3h ago")' },
                    { key: 'mm-dd-yyyy', label: 'MM/DD/YYYY' },
                    { key: 'dd-mm-yyyy', label: 'DD/MM/YYYY' }
                  ].map((formatObj) => (
                    <button
                      key={formatObj.key}
                      onClick={() => handleUpdate('dateFormat', formatObj.key as any, 'Date Timestamp')}
                      className={`px-3 py-3 text-[9px] font-mono font-bold uppercase border rounded-xl transition duration-200 cursor-pointer ${
                        settings.dateFormat === formatObj.key
                          ? 'border-rose-600 bg-rose-50/20 text-rose-700 font-bold shadow-sm'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-500'
                      }`}
                    >
                      {formatObj.label}
                    </button>
                  ))}
                </div>
              </div>

            </div>
          )}

          {/* Section 5: Privacy */}
          {activeSection === 'privacy' && (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm animate-fade-in space-y-6">
              
              <div>
                <h3 className="text-base font-bold text-slate-900">Privacy & Local Storage Cache</h3>
                <p className="text-xs text-slate-400 mt-0.5 font-sans">Manage your client footprint logs, historical trails and browser cache configurations.</p>
              </div>

              <div className="space-y-2">
                <ToggleSwitch
                  checked={settings.trackHistory}
                  onChange={(val) => handleUpdate('trackHistory', val, 'Reading History Tracking')}
                  label="Keep Local Log of My Reading History"
                  desc="ALLOW BEYOND INSIGHT TO COMPILE A LOCAL TIMELINE CHART OF RECENTLY READ DEVELOPMENTS"
                />
              </div>

              {/* Flush Cache button */}
              <div className="pt-5 border-t border-slate-100 flex flex-col gap-3">
                <div>
                  <h4 className="text-xs font-mono uppercase tracking-widest text-slate-400 font-bold mb-1">Delete Local Account Blueprint</h4>
                  <p className="text-[10px] text-slate-400 font-mono uppercase">Flush all cookies, cached preferences, layouts and timeline tables. Bookmarks are saved securely on servers.</p>
                </div>

                {clearSuccess ? (
                  <div className="bg-rose-50 border border-rose-100 text-rose-700 px-4 py-2.5 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 animate-pulse uppercase">
                    <Check className="h-4 w-4 text-emerald-500" />
                    All local data cleared successfully. Reloading...
                  </div>
                ) : showClearConfirm ? (
                  <div className="bg-rose-50/60 border border-rose-100 p-4 rounded-xl flex flex-col gap-3">
                    <p className="text-xs font-mono font-bold text-rose-700 flex items-center gap-1.5 uppercase">
                      <AlertCircle className="h-4 w-4 animate-bounce" />
                      ARE YOU ABSOLUTELY SURE? THIS OPERATION CANNOT BE UNDONE.
                    </p>
                    <div className="flex gap-2.5">
                      <button
                        onClick={triggerClearAll}
                        className="bg-red-600 hover:bg-red-700 text-white text-[10px] font-mono font-bold uppercase tracking-wider px-4 py-2 rounded-lg cursor-pointer"
                      >
                        Yes, Clear Cache
                      </button>
                      <button
                        onClick={() => setShowClearConfirm(false)}
                        className="bg-slate-200 hover:bg-slate-300 text-slate-700 text-[10px] font-mono font-bold uppercase tracking-wider px-4 py-2 rounded-lg cursor-pointer"
                      >
                        Abort
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowClearConfirm(true)}
                    className="w-fit border border-rose-200 hover:border-rose-300 bg-rose-50/50 hover:bg-rose-50 text-rose-600 hover:text-rose-700 text-[10px] font-mono font-bold uppercase tracking-wider px-4 py-2.5 rounded-xl transition duration-200 cursor-pointer"
                  >
                    Clear All Cache & Preferences
                  </button>
                )}
              </div>

            </div>
          )}

          {/* Section: Reading History Timeline */}
          {activeSection === 'history' && (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm animate-fade-in space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Your Reading History Timeline</h3>
                  <p className="text-xs text-slate-400 mt-0.5">Explore your historical trails and recently read digital news developments.</p>
                </div>
                <span className="text-[10px] font-mono bg-indigo-50 border border-indigo-100 text-indigo-700 px-3 py-1 rounded-full font-bold">
                  {readHistoryArticles.length} LOGGED ITEMS
                </span>
              </div>

              {/* Toggle switch inside history for direct control! */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-100">
                <ToggleSwitch
                  checked={settings.trackHistory}
                  onChange={(val) => handleUpdate('trackHistory', val, 'Reading History Tracking')}
                  label="Keep Local Log of My Reading History"
                  desc="ALLOW BEYOND INSIGHT TO COMPILE A LOCAL TIMELINE CHART OF RECENTLY READ DEVELOPMENTS"
                />
              </div>

              {historyLoading ? (
                <div className="py-12 flex flex-col items-center justify-center gap-2">
                  <div className="w-6 h-6 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
                  <p className="text-xs text-slate-400 font-mono">Decompressing history log...</p>
                </div>
              ) : readHistoryArticles.length === 0 ? (
                <div className="py-12 text-center border-2 border-dashed border-slate-100 rounded-xl bg-slate-50/50">
                  <Clock className="h-8 w-8 text-slate-300 mx-auto stroke-1 mb-2" />
                  <p className="text-xs text-slate-500 font-bold">No reading history yet</p>
                  <p className="text-[10px] text-slate-400 font-mono mt-0.5 uppercase">START READING NEWS ARTICLES ON BEYOND INSIGHT TO POPULATE THIS TIMELINE</p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Timeline Render */}
                  <div className="relative pl-4 border-l-2 border-slate-100 space-y-5">
                    {(showAllHistory ? readHistoryArticles : readHistoryArticles.slice(0, 10)).map((item, idx) => (
                      <div key={idx} className="relative group">
                        {/* timeline bullet */}
                        <div className="absolute -left-[21px] top-1.5 w-2.5 h-2.5 rounded-full bg-slate-300 group-hover:bg-rose-600 transition-colors border border-white" />
                        
                        <div className="flex gap-3.5 items-start">
                          <img
                            src={item.article.coverImage}
                            alt={item.article.title}
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 object-cover rounded-lg bg-slate-100 shrink-0 border border-slate-100"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span className="bg-slate-100 text-slate-600 text-[8px] font-mono font-bold px-1.5 py-0.5 rounded uppercase">
                                {item.article.categoryName}
                              </span>
                              <span className="text-[9px] font-mono text-slate-400 font-semibold uppercase ml-auto">
                                {getRelativeTime(item.readAt)}
                              </span>
                            </div>
                            <h4 
                              onClick={() => {
                                onArticleClick?.(item.article);
                                onClose(); // Close settings when user decides to navigate to an article to read it!
                              }}
                              className="text-xs font-bold text-slate-800 leading-snug line-clamp-1 mt-1 cursor-pointer hover:text-rose-600 transition-colors"
                            >
                              {item.article.title}
                            </h4>
                            <p className="text-[9px] text-slate-400 font-mono mt-0.5">{item.article.sourceName} • {new Date(item.article.publishedAt).toLocaleDateString()}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {readHistoryArticles.length > 10 && (
                    <button
                      onClick={() => setShowAllHistory(!showAllHistory)}
                      className="flex items-center gap-1 text-[10px] font-mono font-black text-rose-600 hover:text-rose-800 uppercase tracking-widest pt-2 cursor-pointer"
                    >
                      {showAllHistory ? (
                        <>
                          <ChevronUp className="h-4 w-4" />
                          Show Less
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-4 w-4" />
                          Show More ({readHistoryArticles.length - 10} more logs)
                        </>
                      )}
                    </button>
                  )}

                  {/* Clear Timeline Option */}
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800">Clear Reading History</p>
                      <p className="text-[9px] text-slate-400 font-mono uppercase">ERASE RECENT STORY LOGS PERMANENTLY FROM YOUR LOCAL DEVICE</p>
                    </div>

                    {showClearHistoryConfirm ? (
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono text-red-500 font-bold animate-pulse">FLUSH TIMELINE?</span>
                        <button
                          onClick={handleClearHistoryLog}
                          className="bg-red-600 hover:bg-red-700 text-white text-[10px] font-mono font-bold uppercase px-3 py-1.5 rounded-lg cursor-pointer animate-fade-in"
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => setShowClearHistoryConfirm(false)}
                          className="bg-slate-100 hover:bg-slate-200 text-slate-600 text-[10px] font-mono font-bold uppercase px-3 py-1.5 rounded-lg cursor-pointer"
                        >
                          Abort
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => setShowClearHistoryConfirm(true)}
                        className="border border-red-200 hover:border-red-300 bg-red-50 text-red-600 text-[10px] font-mono font-bold uppercase px-4 py-2 rounded-xl cursor-pointer hover:bg-red-100 transition animate-fade-in"
                      >
                        Clear History Log
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Section 6: About Portal */}
          {activeSection === 'about' && (
            <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm animate-fade-in space-y-6">
              
              <div>
                <h3 className="text-base font-bold text-slate-900">About Beyond Insight</h3>
                <p className="text-xs text-slate-400 mt-0.5 font-sans">A next-generation AI-augmented, corrupt-free digital journalism environment.</p>
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 text-xs font-mono">
                <div>
                  <p className="text-[10px] text-slate-400 uppercase">Platform Version</p>
                  <p className="text-slate-800 font-bold mt-0.5">2.0.0 (Premium Build)</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 uppercase">Integration Frameworks</p>
                  <p className="text-slate-800 font-bold mt-0.5">React 18, Vite, Express</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 uppercase">Intelligent LLM</p>
                  <p className="text-slate-800 font-bold mt-0.5">Gemini 1.5 Flash Model</p>
                </div>
                <div>
                  <p className="text-[10px] text-slate-400 uppercase">Content Streams</p>
                  <p className="text-slate-800 font-bold mt-0.5">Verified Live Global RSS Streams</p>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  className="bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 text-[10px] font-mono font-bold uppercase px-3.5 py-2 rounded-xl transition duration-150 cursor-pointer"
                >
                  View Changelog
                </button>
                <a
                  href="mailto:beyondinsight1819@gmail.com"
                  className="bg-rose-50 hover:bg-rose-100 border border-rose-100 text-rose-600 text-[10px] font-mono font-bold uppercase px-3.5 py-2 rounded-xl transition duration-150 cursor-pointer"
                >
                  Report a Technical Bug
                </a>
              </div>

              <p className="text-[10px] text-slate-400 font-mono uppercase text-center pt-4 border-t border-slate-100/60">
                Terms of Use • Privacy Policy • © 2026 Beyond Insight
              </p>

            </div>
          )}

        </main>

      </div>

    </div>
  );
}
