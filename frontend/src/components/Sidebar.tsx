'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useState } from 'react'
import { useStoredToken, useStoredUser } from '@/lib/authStore'

interface SidebarProps {
  isOpen: boolean
  onClose?: () => void
}

interface Subscription {
  id: number
  username: string
  avatar: string
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname()
  const token = useStoredToken()
  const user = useStoredUser()
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [loading, setLoading] = useState(true)

  const fetchSubscriptions = useCallback(async () => {
    if (!token || !user) {
      setSubscriptions([])
      setLoading(false)
      return
    }

    try {
      const subsRes = await fetch(`/api/users/${user.id}/subscriptions`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (subsRes.ok) {
        const data = await subsRes.json()
        setSubscriptions(Array.isArray(data) ? data : [])
      } else {
        console.warn('Sidebar: API error', subsRes.status)
        setSubscriptions([])
      }
    } catch (err) {
      console.error('Sidebar: error', err)
      setSubscriptions([])
    } finally {
      setLoading(false)
    }
  }, [token, user])

  // При монтировании и при смене авторизации
  useEffect(() => {
    const load = async () => {
      await fetchSubscriptions()
    }
    void load()
  }, [fetchSubscriptions])

  // Слушаем событие изменения авторизации (вход/выход)
  useEffect(() => {
    const handleAuthChange = () => {
      void fetchSubscriptions()
    }
    window.addEventListener('auth-state-changed', handleAuthChange)
    return () => {
      window.removeEventListener('auth-state-changed', handleAuthChange)
    }
  }, [fetchSubscriptions])

  // Слушаем событие обновления подписок (после подписки/отписки)
  useEffect(() => {
    const handleSubscriptionUpdate = () => {
      void fetchSubscriptions()
    }
    window.addEventListener('subscription-updated', handleSubscriptionUpdate)
    return () => {
      window.removeEventListener('subscription-updated', handleSubscriptionUpdate)
    }
  }, [fetchSubscriptions])

  const menuItems = [
    { icon: '🏠', label: 'Главная', href: '/' },
    { icon: '🔥', label: 'Тренды', href: '/trending' },
    { icon: '👍', label: 'Понравившиеся', href: '/liked' },
    { icon: '⏰', label: 'Смотреть позже', href: '/watch-later' },
    { icon: '📹', label: 'Shorts', href: '/shorts' },
  ]

  return (
    <aside
      className={`
        fixed lg:static top-0 left-0 h-full w-[280px] bg-[#FAFAFA] border-r border-[#E0E0E0] z-50
        transition-transform duration-300 ease-in-out
        ${isOpen ? 'translate-x-0' : '-translate-x-full'}
        lg:translate-x-0
      `}
    >
      <nav className="p-2 space-y-1 overflow-y-auto h-full">
        {menuItems.map((item) => {
          const isActive = pathname === item.href
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`
                flex items-center gap-4 px-3 py-2.5 rounded-xl transition-all
                ${isActive
                  ? 'bg-[#FF6B6B]/10 text-[#FF6B6B]'
                  : 'text-[#1A1A1A] hover:bg-[#F5F5F5]'
                }
              `}
            >
              <span className="text-xl w-7 text-center flex-shrink-0">{item.icon}</span>
              <span className="text-sm font-medium">{item.label}</span>
            </Link>
          )
        })}

        <div className="border-t border-[#E0E0E0] my-2 pt-2">
          <p className="text-xs text-gray-400 px-3 py-1 font-semibold uppercase tracking-wider">
            Подписки
          </p>
          <div className="space-y-1">
            {loading ? (
              <div className="px-3 py-2 text-sm text-gray-400">Загрузка...</div>
            ) : subscriptions.length === 0 ? (
              <div className="px-3 py-2 text-sm text-gray-400">Нет подписок</div>
            ) : (
              subscriptions.slice(0, 5).map((sub) => (
                <Link
                  key={sub.id}
                  href={`/profile/${sub.id}`}
                  onClick={onClose}
                  className="flex items-center gap-4 px-3 py-2.5 rounded-xl hover:bg-[#F5F5F5] transition-all text-[#1A1A1A]"
                >
                  <span className="w-6 h-6 bg-gradient-to-br from-[#FF6B6B] to-[#FF5252] rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                    {sub.username?.[0]?.toUpperCase() || '?'}
                  </span>
                  <span className="text-sm font-medium truncate">{sub.username || 'Unknown'}</span>
                </Link>
              ))
            )}
          </div>
        </div>
      </nav>
    </aside>
  )
}
