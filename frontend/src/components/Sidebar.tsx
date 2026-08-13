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
    const token = localStorage.getItem('token')
    const userStr = localStorage.getItem('user')
    
    if (!token || !userStr) {
      setLoading(false)
      return
    }

    try {
      // ✅ Получаем user.id из localStorage
      const user = JSON.parse(userStr)
      const userId = user.id

      console.log('📋 Sidebar: fetching subscriptions for user:', userId)

      const subsRes = await fetch(`http://localhost:8080/api/users/${userId}/subscriptions`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })

      if (subsRes.ok) {
        const data = await subsRes.json()
        console.log('📋 Sidebar: subscriptions loaded:', data)
        setSubscriptions(Array.isArray(data) ? data : [])
      } else {
        console.warn('📋 Sidebar: subscriptions API returned:', subsRes.status)
        setSubscriptions([])
      }
    } catch (err) {
      console.error('📋 Sidebar: error fetching subscriptions:', err)
      setSubscriptions([])
    } finally {
      setLoading(false)
    }
  }

  // Загружаем подписки при первом рендере
  useEffect(() => {
    fetchSubscriptions()
  }, [])

  // Подписываемся на событие обновления подписок
  useEffect(() => {
    const handleSubscriptionUpdate = () => {
      console.log('📋 Sidebar: subscription-updated event received!')
      fetchSubscriptions()
    }

    window.addEventListener('subscription-updated', handleSubscriptionUpdate)
    return () => {
      window.removeEventListener('subscription-updated', handleSubscriptionUpdate)
    }
  }, [])

  const menuItems = [
    { icon: '🏠', label: 'Главная', href: '/' },
    { icon: '🔥', label: 'Тренды', href: '/trending' },
    { icon: '📋', label: 'Подписки', href: '/feed' },
    { icon: '📚', label: 'Библиотека', href: '/library' },
    { icon: '📜', label: 'История', href: '/history' },
    { icon: '⏰', label: 'Смотреть позже', href: '/watch-later' },
    { icon: '👍', label: 'Понравившиеся', href: '/liked' },
    { icon: '📹', label: 'Шортсы', href: '/shorts' },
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
      <div className="h-16 flex items-center px-4 border-b border-[#E0E0E0] lg:hidden">
        <Link href="/" className="flex items-center gap-2" onClick={onClose}>
          <div className="w-10 h-10 bg-[#FF6B6B] rounded-xl flex items-center justify-center glow-coral">
            <svg className="w-6 h-6 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z" />
            </svg>
          </div>
          <span className="text-xl font-bold text-[#1A1A1A]">Smotrub</span>
        </Link>
      </div>

      <nav className="p-2 space-y-1 overflow-y-auto h-[calc(100vh-64px)] lg:h-[calc(100vh-64px)]">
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
              <span className="text-xl w-6 text-center">{item.icon}</span>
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
                  <span className="w-6 h-6 bg-gradient-to-br from-[#FF6B6B] to-[#FF5252] rounded-full flex items-center justify-center text-white text-xs font-bold">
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
