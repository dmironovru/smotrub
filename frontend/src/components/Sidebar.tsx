'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState, useEffect } from 'react'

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
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [loading, setLoading] = useState(true)

  const fetchSubscriptions = async () => {
    console.log('📋 Sidebar: fetchSubscriptions STARTED')
    const token = localStorage.getItem('token')
    const userStr = localStorage.getItem('user')
    
    console.log('📋 Sidebar: token exists?', !!token)
    console.log('📋 Sidebar: userStr exists?', !!userStr)
    
    if (!token || !userStr) {
      console.log('📋 Sidebar: No token or user')
      setSubscriptions([])
      setLoading(false)
      return
    }

    try {
      const user = JSON.parse(userStr)
      const userId = user.id
      console.log('📋 Sidebar: userId =', userId)

      const subsRes = await fetch(`http://localhost:8080/api/users/${userId}/subscriptions`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      console.log('📋 Sidebar: API status =', subsRes.status)

      if (subsRes.ok) {
        const data = await subsRes.json()
        console.log('📋 Sidebar: subscriptions loaded:', data)
        setSubscriptions(Array.isArray(data) ? data : [])
      } else {
        console.warn('📋 Sidebar: API error', subsRes.status)
        setSubscriptions([])
      }
    } catch (err) {
      console.error('📋 Sidebar: error', err)
      setSubscriptions([])
    } finally {
      setLoading(false)
    }
  }

  // При монтировании
  useEffect(() => {
    console.log('📋 Sidebar: initial useEffect')
    fetchSubscriptions()
  }, [])

  // Слушаем событие изменения авторизации (вход/выход)
  useEffect(() => {
    console.log('📋 Sidebar: setting up auth-state-changed listener')
    const handleAuthChange = () => {
      console.log('📋 Sidebar: auth-state-changed event received!')
      fetchSubscriptions()
    }
    window.addEventListener('auth-state-changed', handleAuthChange)
    return () => {
      console.log('📋 Sidebar: removing auth-state-changed listener')
      window.removeEventListener('auth-state-changed', handleAuthChange)
    }
  }, [])

  // Слушаем событие обновления подписок (после подписки/отписки)
  useEffect(() => {
    console.log('📋 Sidebar: setting up subscription-updated listener')
    const handleSubscriptionUpdate = () => {
      console.log('📋 Sidebar: subscription-updated event received!')
      fetchSubscriptions()
    }
    window.addEventListener('subscription-updated', handleSubscriptionUpdate)
    return () => {
      console.log('📋 Sidebar: removing subscription-updated listener')
      window.removeEventListener('subscription-updated', handleSubscriptionUpdate)
    }
  }, [])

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
