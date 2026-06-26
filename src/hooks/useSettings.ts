import { useState, useEffect, useCallback } from 'react';

export interface AppSettings {
  notifBreaking: boolean;
  notifTrending: boolean;
  notifNewsletter: boolean;
  notifComments: boolean;
  fontSize: number;
  readingWidth: 'compact' | 'normal' | 'wide';
  reduceMotion: boolean;
  defaultCategory: string;
  articlesPerPage: number;
  showAiPanel: boolean;
  filteredTopics: string[];
  timeFormat: '12hr' | '24hr';
  dateFormat: 'relative' | 'dd-mm-yyyy' | 'mm-dd-yyyy';
  trackHistory: boolean;
  theme: 'light' | 'dark' | 'spatial';
}

const DEFAULTS: AppSettings = {
  notifBreaking: true,
  notifTrending: true,
  notifNewsletter: true,
  notifComments: false,
  fontSize: 16,
  readingWidth: 'normal',
  reduceMotion: false,
  defaultCategory: 'all',
  articlesPerPage: 9,
  showAiPanel: true,
  filteredTopics: [],
  timeFormat: '12hr',
  dateFormat: 'relative',
  trackHistory: true,
  theme: 'light',
};

function loadSettings(): AppSettings {
  const s = DEFAULTS;
  return {
    notifBreaking: localStorage.getItem('bs_notif_breaking') !== 'false',
    notifTrending: localStorage.getItem('bs_notif_trending') !== 'false',
    notifNewsletter: localStorage.getItem('bs_notif_newsletter') !== 'false',
    notifComments: localStorage.getItem('bs_notif_comments') === 'true',
    fontSize: Number(localStorage.getItem('bs_font_size')) || s.fontSize,
    readingWidth: (localStorage.getItem('bs_reading_width') as AppSettings['readingWidth']) || s.readingWidth,
    reduceMotion: localStorage.getItem('bs_reduce_motion') === 'true',
    defaultCategory: localStorage.getItem('bs_default_category') || s.defaultCategory,
    articlesPerPage: Number(localStorage.getItem('bs_articles_per_page')) || s.articlesPerPage,
    showAiPanel: localStorage.getItem('bs_show_ai_panel') !== 'false',
    filteredTopics: JSON.parse(localStorage.getItem('bs_filtered_topics') || '[]'),
    timeFormat: (localStorage.getItem('bs_time_format') as AppSettings['timeFormat']) || s.timeFormat,
    dateFormat: (localStorage.getItem('bs_date_format') as AppSettings['dateFormat']) || s.dateFormat,
    trackHistory: localStorage.getItem('bs_track_history') !== 'false',
    theme: (localStorage.getItem('bs_theme') as AppSettings['theme']) || s.theme,
  };
}

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(loadSettings);

  const updateSetting = useCallback(<K extends keyof AppSettings>(key: K, value: AppSettings[K]) => {
    // Map setting key → localStorage key
    const lsKeyMap: Record<keyof AppSettings, string> = {
      notifBreaking: 'bs_notif_breaking',
      notifTrending: 'bs_notif_trending',
      notifNewsletter: 'bs_notif_newsletter',
      notifComments: 'bs_notif_comments',
      fontSize: 'bs_font_size',
      readingWidth: 'bs_reading_width',
      reduceMotion: 'bs_reduce_motion',
      defaultCategory: 'bs_default_category',
      articlesPerPage: 'bs_articles_per_page',
      showAiPanel: 'bs_show_ai_panel',
      filteredTopics: 'bs_filtered_topics',
      timeFormat: 'bs_time_format',
      dateFormat: 'bs_date_format',
      trackHistory: 'bs_track_history',
      theme: 'bs_theme',
    };

    const lsValue = Array.isArray(value) ? JSON.stringify(value) : String(value);
    localStorage.setItem(lsKeyMap[key], lsValue);
    setSettings(prev => ({ ...prev, [key]: value }));

    // Dispatch custom event so other components can react
    window.dispatchEvent(new CustomEvent('bs-settings-change', { detail: { key, value } }));
  }, []);

  // Listen for settings changes from other tabs/windows
  useEffect(() => {
    const handler = () => setSettings(loadSettings());
    window.addEventListener('storage', handler);
    window.addEventListener('bs-settings-change', handler as any);
    return () => {
      window.removeEventListener('storage', handler);
      window.removeEventListener('bs-settings-change', handler as any);
    };
  }, []);

  return { settings, updateSetting };
}
