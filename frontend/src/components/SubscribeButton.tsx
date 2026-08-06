'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface Props {
  authorId: number
  initialSubscribed: boolean
  initialSubscribersCount: number
}

export default function SubscribeButton({ authorId, initialSubscribed, initialSubscribersCount }: Props) {
  const router = useRouter()
  const [subscribed, setSubscribed] = useState(initialSubscribed)
  const [subscribersCount, setSubscribersCount] = useState(initialSubscribersCount)
  const [loading, setLoading] = useState(false)
  const [isAuthorized, setIsAuthorized] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('token')
    setIsAuthorized(!!token)
    
    if (token) {
      fetch(`http://localhost:8080/api/users/${authorId}/check-subscription`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => setSubscribed(data.subscribed))
        .catch(err => console.error(err))
    }
  }, [authorId])

  const handleSubscribe = async () => {
    const token = localStorage.getItem('token')
    
    if (!token) {
      alert('🔐 Войдите чтобы подписаться!')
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
        body: JSON.stringify({ author_id: authorId }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Ошибка')
      }

      setSubscribed(data.subscribed)
      setSubscribersCount(prev => data.subscribed ? prev + 1 : prev - 1)
    } catch (err: any) {
      console.error(err)
      alert(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleSubscribe}
      disabled={loading}
      className={`px-6 py-2.5 rounded-full font-semibold transition-all ${
        subscribed
          ? 'bg-[#F5F5F5] text-gray-600 border border-[#E0E0E0] hover:border-red-300 hover:text-red-500'
          : 'bg-[#FF6B6B] text-white hover:bg-[#FF5252] glow-coral'
      } disabled:opacity-50 disabled:cursor-not-allowed`}
    >
      {loading ? '...' : subscribed ? '✓ Вы подписаны' : 'Подписаться'}
    </button>
  )
}
