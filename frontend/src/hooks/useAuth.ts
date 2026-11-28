'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getMe, removeToken, User, isAuthenticated } from '@/lib/api';

export function useAuth() {
  const router = useRouter();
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
      } catch {
        removeToken();
        setUser(null);
      } finally {
        setLoading(false);
      }
    };
    void fetchUser();
  }, []);

  const logout = () => {
    removeToken();
    setUser(null);
    router.push('/');
  };

  return { user, loading, logout, isAuthenticated: !!user };
}
