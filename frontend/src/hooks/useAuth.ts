'use client';

import { useEffect, useState } from 'react';
import { getMe, getToken, removeToken, User, isAuthenticated } from '@/lib/api';

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchUser = async () => {
      if (!isAuthenticated()) {
        setLoading(false);
        return;
      }
      try {
        const userData = await getMe();
        setUser(userData);
      } catch (error) {
        removeToken();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, []);

  const logout = () => {
    removeToken();
    setUser(null);
    window.location.href = '/';
  };

  return { user, loading, logout, isAuthenticated: !!user };
}
