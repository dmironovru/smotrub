'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'

interface Props {
  authorId: number
  currentUserId?: number
}

export default function SubscribeButton({ authorId, currentUserId }: Props) {
  const router = useRouter()
  const [subscribed, setSubscribed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const checkSubscription = async () => {
      if (!currentUserId || currentUserId === authorId) {
        setLoading(false)
        return
      }

      const token = localStorage.getItem('token')
      if (!token) {
        setLoading(false)
        return
      }

      try {
        const res = await fetch(`http://localhost:8080/api/users/${authorId}/check-subscription`, {
          headers: { 'Authorization': `Bearer ${token}` }
        })

        // Если 404 — роут не найден (бэкенд ещё не готов)
        if (res.status === 404) {
          console.warn('Subscribe API not ready yet')
          setLoading(false)
          return
        }

        // Если не 200 — другая ошибка
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`)
        }

        const data = await res.json()
        setSubscribed(data.subscribed)
      } catch (err: any) {
        console.error('Check subscription error:', err)
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    checkSubscription()
  }, [authorId, currentUserId])

  const handleSubscribe = async () => {
    if (!currentUserId) {
      router.push('/login?redirect=' + window.location.pathname)
      return
    }

    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/login')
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
        throw new Error(data.error || 'Ошибка подписки')
      }

      const data = await res.json()
      setSubscribed(data.subscribed)
    } catch (err: any) {
      console.error('Subscribe error:', err)
      alert(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Если это профиль автора — не показываем кнопку
  if (!currentUserId || currentUserId === authorId) {
    return null
  }

  return (
    <button
      onClick={handleSubscribe}
      disabled={loading}
      className={`px-6 py-2 rounded-full font-semibold transition-colors ${
        subscribed
          ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
          : 'bg-[#FF6B6B] text-white hover:bg-[#FF5252]'
      } disabled:opacity-50`}
    >
      {loading ? '...' : subscribed ? '✓ Подписан' : 'Подписаться'}
    </button>
  )
}
