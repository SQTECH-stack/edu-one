import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '@/lib/api';

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  content?: string;
  read: boolean;
  created_at: string;
}

function getToken() {
  return localStorage.getItem('token');
}

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetch = useCallback(async () => {
    if (!getToken()) return; // 未登录时不请求
    try {
      const data = await api.get('/notifications');
      setNotifications(data);
      setUnreadCount(data.filter((n: Notification) => !n.read).length);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    fetch();
    intervalRef.current = setInterval(fetch, 30000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetch]);

  const markRead = async (id: string) => {
    if (!getToken()) return;
    await api.put(`/notifications/${id}/read`);
    fetch();
  };

  const markAllRead = async () => {
    if (!getToken()) return;
    await api.put('/notifications/read-all');
    fetch();
  };

  return { notifications, unreadCount, markRead, markAllRead, refresh: fetch };
}
