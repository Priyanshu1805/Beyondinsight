import React, { useState, useEffect, useRef } from 'react';
import { Bell, BellOff, X, CheckCheck, Trash2, Zap, TrendingUp, Sun, MessageSquare, AlertCircle } from 'lucide-react';
import {
  getInAppNotifs,
  getUnreadCount,
  markAllNotifsRead,
  clearAllNotifs,
  InAppNotif,
  requestNotificationPermission,
} from '../utils/notifications';

interface NotificationCenterProps {
  onArticleOpen?: (articleId: string) => void;
}

const TYPE_CONFIG = {
  breaking: { icon: Zap, color: 'text-rose-500', bg: 'bg-rose-50', border: 'border-rose-100', label: 'Breaking' },
  trending: { icon: TrendingUp, color: 'text-indigo-500', bg: 'bg-indigo-50', border: 'border-indigo-100', label: 'Trending' },
  bulletin: { icon: Sun, color: 'text-amber-500', bg: 'bg-amber-50', border: 'border-amber-100', label: 'Daily Digest' },
  comment: { icon: MessageSquare, color: 'text-emerald-500', bg: 'bg-emerald-50', border: 'border-emerald-100', label: 'Comment' },
};

function formatRelativeTime(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

export default function NotificationCenter({ onArticleOpen }: NotificationCenterProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [notifs, setNotifs] = useState<InAppNotif[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [permissionState, setPermissionState] = useState<'default' | 'granted' | 'denied'>('default');
  const dropdownRef = useRef<HTMLDivElement>(null);

  const refreshList = () => {
    setNotifs(getInAppNotifs());
    setUnreadCount(getUnreadCount());
  };

  useEffect(() => {
    refreshList();
    
    if (typeof window !== 'undefined' && 'Notification' in window) {
      setPermissionState(Notification.permission);
    }

    // Connect to live notification events dispatched by the engine
    const handleNewNotif = () => refreshList();
    const handleNotifsUpdated = () => refreshList();

    window.addEventListener('beyondinsight-new-notif', handleNewNotif);
    window.addEventListener('beyondinsight-notifs-updated', handleNotifsUpdated);

    return () => {
      window.removeEventListener('beyondinsight-new-notif', handleNewNotif);
      window.removeEventListener('beyondinsight-notifs-updated', handleNotifsUpdated);
    };
  }, []);

  // Dropdown dismiss handler when clicking outside
  useEffect(() => {
    if (!isOpen) return;
    const clickHandler = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', clickHandler);
    return () => document.removeEventListener('mousedown', clickHandler);
  }, [isOpen]);

  const toggleDropdown = () => {
    setIsOpen(prev => !prev);
    if (!isOpen) {
      // Mark all read slightly after viewing to give visual cue of unread states clearing
      setTimeout(() => {
        markAllNotifsRead();
        setUnreadCount(0);
      }, 1000);
    }
  };

  const handleRequestPermission = async () => {
    const granted = await requestNotificationPermission();
    setPermissionState(granted ? 'granted' : 'denied');
  };

  return (
    <div id="notification-center-container" className="relative" ref={dropdownRef}>
      {/* Notification Toggle Button */}
      <button
        id="notification-bell-btn"
        onClick={toggleDropdown}
        className={`relative p-2.5 rounded-xl transition duration-200 cursor-pointer flex items-center justify-center border ${
          isOpen
            ? 'bg-slate-900 border-slate-900 text-white'
            : 'text-slate-500 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border-slate-200/60'
        }`}
        title="Intelligence Notifications"
      >
        <Bell className="h-4.5 w-4.5" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-4.5 bg-rose-600 text-white text-[9px] font-black rounded-full flex items-center justify-center px-1 border-2 border-white animate-pulse">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Floating Dropdown Panel */}
      {isOpen && (
        <div id="notification-dropdown" className="absolute right-0 top-12 w-80 sm:w-88 bg-white border border-slate-200 rounded-2xl shadow-xl z-[200] overflow-hidden animate-fade-in">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/50">
            <div>
              <h3 className="text-xs font-mono font-bold text-slate-900 uppercase tracking-wide">Intelligence Desk</h3>
              <p className="text-[10px] text-slate-400 font-mono mt-0.5">LATEST PLATFORM ALERTS</p>
            </div>
            
            <div className="flex items-center gap-1.5">
              {notifs.length > 0 && (
                <>
                  <button
                    onClick={() => { markAllNotifsRead(); refreshList(); }}
                    className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
                    title="Mark all read"
                  >
                    <CheckCheck className="h-4 w-4" />
                  </button>
                  <button
                    onClick={() => { clearAllNotifs(); refreshList(); }}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                    title="Clear history"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </>
              )}
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Browser Permission Prompt banner if not allowed */}
          {permissionState !== 'granted' && (
            <div className="mx-3.5 mt-3.5 p-3 bg-amber-50/70 border border-amber-100 rounded-xl flex items-start gap-2.5">
              <BellOff className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-bold text-amber-800 leading-tight">System Push is Offline</p>
                <p className="text-[10px] text-amber-600 mt-0.5 leading-snug">Allow browser notices to receive urgent news flashes when the tab is in the background.</p>
                <button
                  onClick={handleRequestPermission}
                  className="mt-2 text-[9px] font-bold text-white bg-amber-600 hover:bg-amber-700 px-3 py-1 rounded-lg transition cursor-pointer"
                >
                  Enable Push Notifications
                </button>
              </div>
            </div>
          )}

          {/* Notification List Container */}
          <div className="max-h-96 overflow-y-auto divide-y divide-slate-100">
            {notifs.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-6 text-center text-slate-400">
                <AlertCircle className="h-8 w-8 mb-2.5 stroke-1 text-slate-300" />
                <p className="text-xs font-bold text-slate-700">All quiet at the moment</p>
                <p className="text-[10px] text-slate-400 font-mono mt-0.5 leading-relaxed uppercase">
                  Breaking alerts, daily intelligence summaries, and conversation replies will appear on this timeline.
                </p>
              </div>
            ) : (
              notifs.map(notif => {
                const config = TYPE_CONFIG[notif.type] || TYPE_CONFIG.breaking;
                const IconComponent = config.icon;
                
                return (
                  <div
                    key={notif.id}
                    onClick={() => {
                      if (notif.articleId && onArticleOpen) {
                        onArticleOpen(notif.articleId);
                        setIsOpen(false);
                      }
                    }}
                    className={`w-full text-left flex items-start gap-3.5 px-4 py-3.5 transition duration-150 relative ${
                      notif.articleId ? 'cursor-pointer hover:bg-slate-50' : 'bg-white'
                    } ${!notif.read ? 'bg-slate-50/40' : ''}`}
                  >
                    {/* Unread dot indicator */}
                    {!notif.read && (
                      <span className="absolute left-1.5 top-1/2 -translate-y-1/2 w-1.5 h-1.5 rounded-full bg-rose-600" />
                    )}

                    {/* Icon wrapper */}
                    <div className={`p-2 rounded-xl shrink-0 border ${config.bg} ${config.border}`}>
                      <IconComponent className={`h-4 w-4 ${config.color}`} />
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="bg-slate-100 text-slate-600 text-[8px] font-mono font-bold px-1.5 py-0.5 rounded uppercase">
                          {config.label}
                        </span>
                        <span className="text-[9px] font-mono text-slate-400">
                          {formatRelativeTime(notif.createdAt)}
                        </span>
                      </div>
                      
                      <h4 className={`text-xs text-slate-800 leading-snug mt-1.5 ${notif.articleId ? 'font-bold hover:text-indigo-600' : 'font-medium'}`}>
                        {notif.title}
                      </h4>
                      <p className="text-[11px] text-slate-500 mt-1 leading-normal line-clamp-2">
                        {notif.body}
                      </p>
                      
                      {notif.articleId && (
                        <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold text-indigo-600 hover:text-indigo-800 uppercase mt-2">
                          Read Full Story →
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer controls instruction */}
          <div className="border-t border-slate-100 px-4 py-2.5 bg-slate-50/80 text-center">
            <p className="text-[9px] text-slate-400 font-mono uppercase tracking-wider">
              Control alerts from Settings → Notification Center
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
