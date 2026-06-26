/** Browser Notification permission handler */
export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof window === 'undefined' || !('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied') return false;
  const result = await Notification.requestPermission();
  return result === 'granted';
}

/** Display a real desktop/browser notification if permitted */
export function showBrowserNotification(title: string, body: string, options?: {
  icon?: string;
  tag?: string;
  onClick?: () => void;
}) {
  if (typeof window === 'undefined' || !('Notification' in window) || Notification.permission !== 'granted') return;

  const notif = new Notification(title, {
    body,
    icon: options?.icon || '/favicon.ico',
    tag: options?.tag || 'beyondinsight',
  });

  if (options?.onClick) {
    notif.onclick = () => {
      window.focus();
      notif.close();
      options.onClick!();
    };
  }

  // Auto close after 6 seconds
  setTimeout(() => notif.close(), 6000);
}

/** Check if specific notification settings are enabled */
export function isNotifEnabled(key: 'notifBreaking' | 'notifTrending' | 'notifNewsletter' | 'notifComments'): boolean {
  if (typeof window === 'undefined') return false;
  if (key === 'notifBreaking') return localStorage.getItem('bs_notif_breaking') !== 'false';
  if (key === 'notifTrending') return localStorage.getItem('bs_notif_trending') !== 'false';
  if (key === 'notifNewsletter') return localStorage.getItem('bs_notif_newsletter') !== 'false';
  if (key === 'notifComments') return localStorage.getItem('bs_notif_comments') === 'true';
  return true;
}

/** In-app notification queue data types */
export interface InAppNotif {
  id: string;
  type: 'breaking' | 'trending' | 'bulletin' | 'comment';
  title: string;
  body: string;
  articleId?: string;
  createdAt: string;
  read: boolean;
}

export function getInAppNotifs(): InAppNotif[] {
  if (typeof window === 'undefined') return [];
  try {
    return JSON.parse(localStorage.getItem('beyondinsight_in_app_notifs') || '[]');
  } catch {
    return [];
  }
}

export function addInAppNotif(notif: Omit<InAppNotif, 'id' | 'createdAt' | 'read'>) {
  if (typeof window === 'undefined') return null;
  const all = getInAppNotifs();
  const newNotif: InAppNotif = {
    ...notif,
    id: `n_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    createdAt: new Date().toISOString(),
    read: false,
  };
  // Store up to 25 items in cache
  const updated = [newNotif, ...all].slice(0, 25);
  localStorage.setItem('beyondinsight_in_app_notifs', JSON.stringify(updated));
  
  // Dispatch event to refresh live views instantly
  window.dispatchEvent(new CustomEvent('beyondinsight-new-notif', { detail: newNotif }));
  return newNotif;
}

export function markAllNotifsRead() {
  if (typeof window === 'undefined') return;
  const all = getInAppNotifs().map(n => ({ ...n, read: true }));
  localStorage.setItem('beyondinsight_in_app_notifs', JSON.stringify(all));
  window.dispatchEvent(new CustomEvent('beyondinsight-notifs-updated'));
}

export function clearAllNotifs() {
  if (typeof window === 'undefined') return;
  localStorage.setItem('beyondinsight_in_app_notifs', '[]');
  window.dispatchEvent(new CustomEvent('beyondinsight-notifs-updated'));
}

export function getUnreadCount(): number {
  return getInAppNotifs().filter(n => !n.read).length;
}
