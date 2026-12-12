// Centralized analytics service with Realtime Heartbeat and GA4 forwarding

export interface AnalyticsStats {
  onlineUsers: number;
  today: {
    total: number;
    whatsapp: number;
    calls: number;
    queries: number;
  };
  thisMonth: {
    total: number;
    whatsapp: number;
    calls: number;
  };
  allTime: {
    total: number;
    whatsapp: number;
    calls: number;
    queries: number;
  };
  dailyBreakdown: Array<{
    date: string;
    total: number;
    whatsapp: number;
    calls: number;
    views: number;
  }>;
  monthlyBreakdown: Array<{
    month: string;
    total: number;
    whatsapp: number;
    calls: number;
    views: number;
  }>;
  topActions: Array<{
    event_name: string;
    label: string;
    count: number;
  }>;
  recentEvents: Array<{
    id: number;
    event_type: string;
    event_name: string;
    label: string;
    details: string;
    created_at: string;
  }>;
}

declare global {
  interface Window {
    gtag?: (...args: any[]) => void;
    dataLayer?: any[];
  }
}

// Ensure persistent session ID across page visits
export function getSessionId(): string {
  if (typeof window === 'undefined') return 'server';
  let sid = sessionStorage.getItem('pb_analytics_session_id');
  if (!sid) {
    sid = 'sess_' + Math.random().toString(36).substring(2, 11) + '_' + Date.now();
    sessionStorage.setItem('pb_analytics_session_id', sid);
  }
  return sid;
}

// Track an event (WhatsApp, Call, Search, View, etc.)
export async function trackEvent(
  eventName: string,
  label: string = '',
  details: Record<string, any> = {},
  eventType: 'click' | 'page_view' | 'search' | 'call' = 'click'
) {
  const sessionId = getSessionId();

  // 1. Send to Google Tag Manager (dataLayer) & Google Analytics (gtag)
  try {
    if (typeof window !== 'undefined') {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({
        event: eventName,
        event_category: eventType,
        event_label: label,
        ...details,
      });

      if (typeof window.gtag === 'function') {
        window.gtag('event', eventName, {
          event_category: eventType,
          event_label: label,
          ...details,
        });
      }
    }
  } catch (e) {
    // Ignore gtag/dataLayer errors
  }

  // 2. Send to backend internal SQLite database
  try {
    const payload = JSON.stringify({
      eventType,
      eventName,
      label,
      details,
      sessionId,
      timestamp: new Date().toISOString(),
    });

    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/analytics/event', new Blob([payload], { type: 'application/json' }));
    } else {
      fetch('/api/analytics/event', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      }).catch(() => {});
    }
  } catch (e) {
    // fallback
  }

  // 3. Fallback cache in localStorage for immediate client responsiveness
  try {
    const cacheKey = 'pb_local_events_cache';
    const existing = JSON.parse(localStorage.getItem(cacheKey) || '[]');
    existing.unshift({
      eventName,
      label,
      eventType,
      details,
      created_at: new Date().toISOString(),
    });
    // keep max 50 items
    if (existing.length > 50) existing.pop();
    localStorage.setItem(cacheKey, JSON.stringify(existing));
  } catch (e) {}
}

// Send heartbeat to track online presence
export async function sendHeartbeat(): Promise<number> {
  try {
    const res = await fetch('/api/analytics/heartbeat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId: getSessionId() }),
    });
    if (res.ok) {
      const data = await res.json();
      return data.onlineUsers || 1;
    }
  } catch (e) {
    // Return at least 1 (the current user)
  }
  return 1;
}

export const ADMIN_PASSWORD = 'Ww01843021$';
export const AUTH_STORAGE_KEY = 'pb_admin_auth_status';

export function isLocallyAuthenticated(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    localStorage.getItem(AUTH_STORAGE_KEY) === 'authenticated' ||
    sessionStorage.getItem(AUTH_STORAGE_KEY) === 'authenticated'
  );
}

export function saveLocalAuthentication(remember: boolean): void {
  if (typeof window === 'undefined') return;
  if (remember) {
    localStorage.setItem(AUTH_STORAGE_KEY, 'authenticated');
  } else {
    sessionStorage.setItem(AUTH_STORAGE_KEY, 'authenticated');
  }
}

export function clearLocalAuthentication(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(AUTH_STORAGE_KEY);
  sessionStorage.removeItem(AUTH_STORAGE_KEY);
}

export async function verifyAdminPassword(password: string): Promise<boolean> {
  // First, verify locally
  if (password === ADMIN_PASSWORD) {
    try {
      // Also notify backend
      await fetch('/api/analytics/verify-auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
    } catch {
      // offline fallback
    }
    return true;
  }
  return false;
}

// Fetch stats for Admin Dashboard
export async function fetchAnalyticsStats(password?: string): Promise<AnalyticsStats | null> {
  const pwd = password || ADMIN_PASSWORD;
  try {
    const res = await fetch('/api/analytics/stats', {
      headers: {
        'x-admin-password': pwd,
      },
    });
    if (res.ok) {
      const data = await res.json();
      if (data.success) {
        return data as AnalyticsStats;
      }
    }
  } catch (e) {
    console.error('Failed to fetch analytics from backend:', e);
  }

  // Graceful fallback from localStorage if backend is compiling or restarting
  try {
    const cachedEvents = JSON.parse(localStorage.getItem('pb_local_events_cache') || '[]');
    const whatsappCount = cachedEvents.filter((ev: any) => ev.eventName.startsWith('whatsapp')).length;
    const callCount = cachedEvents.filter((ev: any) => ev.eventName.startsWith('call')).length;
    const queryCount = cachedEvents.filter((ev: any) => ev.eventName.startsWith('search')).length;

    return {
      onlineUsers: 1,
      today: {
        total: cachedEvents.length,
        whatsapp: whatsappCount,
        calls: callCount,
        queries: queryCount,
      },
      thisMonth: {
        total: cachedEvents.length,
        whatsapp: whatsappCount,
        calls: callCount,
      },
      allTime: {
        total: cachedEvents.length,
        whatsapp: whatsappCount,
        calls: callCount,
        queries: queryCount,
      },
      dailyBreakdown: [
        {
          date: new Date().toISOString().split('T')[0],
          total: cachedEvents.length,
          whatsapp: whatsappCount,
          calls: callCount,
          views: 1,
        },
      ],
      monthlyBreakdown: [
        {
          month: new Date().toISOString().substring(0, 7),
          total: cachedEvents.length,
          whatsapp: whatsappCount,
          calls: callCount,
          views: 1,
        },
      ],
      topActions: [
        { event_name: 'whatsapp_geral', label: 'WhatsApp Principal', count: whatsappCount },
        { event_name: 'call_central', label: 'Ligação Telefônica', count: callCount },
      ],
      recentEvents: cachedEvents.slice(0, 15).map((ev: any, idx: number) => ({
        id: idx + 1,
        event_type: ev.eventType || 'click',
        event_name: ev.eventName,
        label: ev.label,
        details: JSON.stringify(ev.details || {}),
        created_at: ev.created_at,
      })),
    };
  } catch {
    return null;
  }
}

// Seed realistic estimated history for past 90 days
export async function seedHistoricalAnalytics(password?: string): Promise<{ success: boolean; message?: string }> {
  const pwd = password || ADMIN_PASSWORD;
  try {
    const res = await fetch('/api/analytics/seed-history', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-password': pwd,
      },
      body: JSON.stringify({ password: pwd }),
    });
    if (res.ok) {
      return await res.json();
    }
  } catch (e) {
    console.error('Failed to seed historical data:', e);
  }
  return { success: false, message: 'Falha ao se comunicar com o servidor.' };
}
