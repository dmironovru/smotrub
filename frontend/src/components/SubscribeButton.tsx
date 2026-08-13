'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

interface Props {
  authorId: number
  currentUserId?: number | null
  initialSubscribed?: boolean
  initialSubscribersCount?: number
  onSubscriptionChange?: () => void
}

export default function SubscribeButton({
  authorId,
  currentUserId,
  initialSubscribed = false,
  initialSubscribersCount = 0,
  onSubscriptionChange
}: Props) {
  const router = useRouter()
  const [subscribed, setSubscribed] = useState(initialSubscribed)
  const [subscribersCount, setSubscribersCount] = useState(initialSubscribersCount)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    const checkSubscription = async () => {
      const token = localStorage.getItem('token')
      if (!token || !authorId) return

      try {
        const res = await fetch(`http://localhost:8080/api/users/${authorId}/check-subscription`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })

        if (res.status === 404) {
          console.warn('Check subscription API not found')
          return
        }

        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`)
        }

        const data = await res.json()
        setSubscribed(data.subscribed)
      } catch (err) {
        console.error('Check subscription error:', err)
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

    if (!authorId) {
      alert('Ошибка: автор не найден')
      return
    }

    setLoading(true)

    try {
      const res = await fetch('http://localhost:8080/api/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ author_id: authorId })
      })

      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error || `Ошибка ${res.status}`)
      }

      const data = await res.json()
      setSubscribed(data.subscribed)
      setSubscribersCount(prev => data.subscribed ? prev + 1 : Math.max(0, prev - 1))

      // Вызываем callback, если передан
      if (onSubscriptionChange) {
        onSubscriptionChange()
      }

      // Отправляем событие для обновления боковой панели
      console.log('🔔 SubscribeButton: dispatching subscription-updated event')
      window.dispatchEvent(new CustomEvent('subscription-updated'))
    } catch (err: any) {
      console.error('Subscribe error:', err)
      if (!err.message.includes('себя')) {
        alert(err.message || 'Ошибка подписки')
      }
    } finally {
      setLoading(false)
    }
  }

  const formatSubscribers = (count: number): string => {
    if (count >= 1000000) return `${(count / 1000000).toFixed(1)}M`
    if (count >= 1000) return `${(count / 1000).toFixed(1)}K`
    return count.toString()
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
      {loading ? '...' : subscribed ? 'Вы подписаны' : `Подписаться ${subscribersCount > 0 ? formatSubscribers(subscribersCount) : ''}`}
    </button>
  )
}
