import { useEffect, useRef } from 'react';
import {
  showBrowserNotification,
  addInAppNotif,
  isNotifEnabled,
} from '../utils/notifications';
import { Article } from '../types';

interface NotificationEngineOptions {
  breakingArticles: Article[];      // From App.tsx
  articles: Article[];              // Current feed articles
  currentUserEmail: string | null;
  isLoggedIn: boolean;
}

export function useNotificationEngine({
  breakingArticles,
  articles,
  currentUserEmail,
  isLoggedIn,
}: NotificationEngineOptions) {

  // ── 1. BREAKING NEWS FLASH ALERT ──────────────────────────────
  const prevBreakingIds = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!isLoggedIn) return;
    if (!isNotifEnabled('notifBreaking')) return;

    breakingArticles.forEach(article => {
      if (!prevBreakingIds.current.has(article.id)) {
        // On first load, record initial list of IDs without triggering notifications to avoid spamming the user on mount
        if (prevBreakingIds.current.size === 0 && breakingArticles.length > 0) {
          breakingArticles.forEach(a => prevBreakingIds.current.add(a.id));
          return;
        }

        // Fresh newly ingested breaking news article!
        prevBreakingIds.current.add(article.id);

        // Show browser OS notification
        showBrowserNotification(
          '🚨 Breaking News — Beyond Insight',
          article.title,
          {
            tag: `breaking-${article.id}`,
            onClick: () => {
              // Fire custom event to navigate and open this article
              window.dispatchEvent(new CustomEvent('beyondinsight-open-article', { detail: article }));
            }
          }
        );

        // Record in-app notification center entry
        addInAppNotif({
          type: 'breaking',
          title: '🚨 Breaking News Alert',
          body: article.title,
          articleId: article.id,
        });
      }
    });
  }, [breakingArticles, isLoggedIn]);


  // ── 2. DAILY TRENDING DIGEST — 12:00 PM Afternoon Schedule ─────────────────
  useEffect(() => {
    if (!isLoggedIn) return;
    if (!isNotifEnabled('notifTrending')) return;
    if (articles.length === 0) return;

    const checkAndTriggerTrending = () => {
      const now = new Date();
      const todayKey = `beyondinsight_trending_notif_${now.toDateString()}`;

      // Check if we already sent today's digest
      if (localStorage.getItem(todayKey)) return;

      // Filter and sort the top trending articles
      const trendingList = [...articles]
        .filter(a => a.isTrending)
        .sort((a, b) => (b.viewsCount || 0) - (a.viewsCount || 0))
        .slice(0, 3);

      if (trendingList.length === 0) return;

      showBrowserNotification(
        '📈 Today\'s Trending — Beyond Insight',
        `Top Trend: ${trendingList[0].title}`,
        {
          tag: 'trending-digest',
          onClick: () => {
            window.dispatchEvent(new CustomEvent('beyondinsight-open-article', { detail: trendingList[0] }));
          }
        }
      );

      addInAppNotif({
        type: 'trending',
        title: '📈 Daily Trending Digest',
        body: `Top reads: ${trendingList.map(a => a.title.slice(0, 35)).join(' · ')}`,
        articleId: trendingList[0].id,
      });

      localStorage.setItem(todayKey, 'sent');
    };

    // Run check once on load
    checkAndTriggerTrending();

    // Check periodically every minute
    const interval = setInterval(checkAndTriggerTrending, 60000);
    return () => clearInterval(interval);
  }, [isLoggedIn, articles]);


  // ── 3. MORNING BULLETIN — 8:00 AM Reminder ─────────────────────────
  useEffect(() => {
    if (!isLoggedIn) return;
    if (!isNotifEnabled('notifNewsletter')) return;

    const checkAndTriggerMorningBulletin = () => {
      const now = new Date();
      // Ensure it is 8 AM onwards
      if (now.getHours() < 8) return;

      const todayKey = `beyondinsight_bulletin_notif_${now.toDateString()}`;
      if (localStorage.getItem(todayKey)) return;

      const userGreeting = currentUserEmail ? currentUserEmail.split('@')[0] : 'Reader';

      showBrowserNotification(
        '☀️ Morning Bulletin — Beyond Insight',
        `Good morning, ${userGreeting}! Your AI-curated intelligence briefing is compiled and ready for review.`,
        { tag: 'morning-bulletin' }
      );

      addInAppNotif({
        type: 'bulletin',
        title: '☀️ Morning Intelligence Bulletin',
        body: `Your custom executive daily brief for ${now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })} is ready.`,
      });

      localStorage.setItem(todayKey, 'sent');
    };

    checkAndTriggerMorningBulletin();

    const interval = setInterval(checkAndTriggerMorningBulletin, 60000);
    return () => clearInterval(interval);
  }, [isLoggedIn, currentUserEmail]);


  // ── 4. COMMENT REPLY & ACTIVITY ALERTS ────────────────────────────────────
  const lastCommentCheck = useRef<number>(Date.now());

  useEffect(() => {
    if (!isLoggedIn) return;
    if (!isNotifEnabled('notifComments')) return;

    const checkRecentCommentsOnReadArticles = async () => {
      try {
        // Read recent article reading logs
        const historyLogString = localStorage.getItem('beyondinsight_read_history');
        if (!historyLogString) return;

        const historyLog: { id: string; readAt: string }[] = JSON.parse(historyLogString);
        if (historyLog.length === 0) return;

        // Take last 5 read article IDs to check for new conversation comments
        const recentReadIds = historyLog.slice(0, 5).map(item => item.id);

        for (const articleId of recentReadIds) {
          const res = await fetch(`/api/comments?articleId=${articleId}`);
          if (!res.ok) continue;
          const comments = await res.json();
          if (!Array.isArray(comments) || comments.length === 0) continue;

          // Find the newest comment
          const newestComment = comments[0]; // Assumed sorted descending by time
          const commentTime = new Date(newestComment.createdAt).getTime();

          if (commentTime > lastCommentCheck.current) {
            // Found a new comment activity!
            const articleRes = await fetch(`/api/articles/${articleId}`);
            if (!articleRes.ok) continue;
            const article = await articleRes.json();

            showBrowserNotification(
              '💬 Comment Conversation Active',
              `${newestComment.userName} commented on: "${article.title}"`,
              {
                tag: `comment-${newestComment.id}`,
                onClick: () => {
                  window.dispatchEvent(new CustomEvent('beyondinsight-open-article', { detail: article }));
                }
              }
            );

            addInAppNotif({
              type: 'comment',
              title: '💬 Conversation Active',
              body: `${newestComment.userName}: "${newestComment.content.slice(0, 70)}..."`,
              articleId,
            });

            // Fast forward checked time threshold
            lastCommentCheck.current = Date.now();
            break; // Fire only one notification per interval check to prevent notification flood
          }
        }
      } catch (err) {
        console.error('Failed checking new comments on read articles:', err);
      }
    };

    // Run initial offset
    lastCommentCheck.current = Date.now();

    // Check periodically every 30 seconds for active thread updates
    const interval = setInterval(checkRecentCommentsOnReadArticles, 30000);
    return () => clearInterval(interval);
  }, [isLoggedIn]);
}
