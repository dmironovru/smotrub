'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

interface Props {
  authorId: number
  currentUserId?: number | null
  initialSubscribed?: boolean
  onSubscriptionChange?: () => void
}

export default function SubscribeButton({
  authorId,
  currentUserId,
  initialSubscribed = false,
  onSubscriptionChange
}: Props) {
  const router = useRouter()
  const [subscribed, setSubscribed] = useState(initialSubscribed)
  const [loading, setLoading] = useState(false)

  // Проверка статуса подписки при загрузке
  useEffect(() => {
    const checkSubscription = async () => {
      const token = localStorage.getItem('token')
      if (!token || !authorId) return

      try {
        const res = await fetch(`http://localhost:8080/api/users/${authorId}/check-subscription`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })

        if (res.ok) {
          const data = await res.json()
          console.log('✅ SubscribeButton: check-subscription result:', data)
          setSubscribed(data.subscribed)
        }
      } catch (err) {
        console.error('❌ SubscribeButton: check-subscription error:', err)
      }
    }

    checkSubscription()
  }, [authorId])

  const handleSubscribe = async () => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/login')
      return
    }

    setLoading(true)

    try {
      console.log('🔔 SubscribeButton: toggling subscription for author:', authorId)

      const res = await fetch('http://localhost:8080/api/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ author_id: authorId })
      })

      const data = await res.json()
      console.log('🔔 SubscribeButton: response:', data)

      if (res.ok) {
        setSubscribed(data.subscribed)
        
        if (onSubscriptionChange) {
          onSubscriptionChange()
        }
        
        // Отправляем событие для обновления сайдбара
        console.log('🔔 SubscribeButton: dispatching subscription-updated event')
        window.dispatchEvent(new CustomEvent('subscription-updated'))
      } else {
        alert(data.error || 'Ошибка подписки')
      }
    } catch (err) {
      console.error('❌ SubscribeButton: error:', err)
    } finally {
      setLoading(false)
    }
  }

  if (currentUserId === authorId) {
    return null
  }

  return (
    <button
      onClick={handleSubscribe}
      disabled={loading}
      className={`px-4 py-1.5 rounded-full font-semibold text-sm transition-all ${
        subscribed
          ? 'bg-[#F5F5F5] text-[#1A1A1A] border border-[#E0E0E0] hover:bg-[#E0E0E0]'
          : 'bg-[#FF6B6B] text-white hover:bg-[#FF5252] glow-coral'
      } disabled:opacity-50 disabled:cursor-not-allowed`}
    >
      {loading ? '...' : subscribed ? 'Вы подписаны' : 'Подписаться'}
    </button>
  )
}
