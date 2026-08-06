'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface Props {
  videoId: number
  initialLikes: number
  initialDislikes: number
  initialUserLike: number
}

export default function LikeButton({ videoId, initialLikes, initialDislikes, initialUserLike }: Props) {
  const router = useRouter()
  const [likes, setLikes] = useState(initialLikes)
  const [dislikes, setDislikes] = useState(initialDislikes)
  const [userLike, setUserLike] = useState(initialUserLike)
  const [loading, setLoading] = useState(false)
  const [isAuthorized, setIsAuthorized] = useState(false)

  useEffect(() => {
    const token = localStorage.getItem('token')
    setIsAuthorized(!!token)
    
    if (token) {
      fetch(`http://localhost:8080/api/videos/${videoId}/likes`, {
        headers: { 'Authorization': `Bearer ${token}` }
      })
        .then(res => res.json())
        .then(data => {
          setLikes(data.likes)
          setDislikes(data.dislikes)
          setUserLike(data.user_like)
        })
        .catch(err => console.error(err))
    }
  }, [videoId])

  const handleLike = async (type: number) => {
    const token = localStorage.getItem('token')
    
    // Блокируем если нет токена
    if (!token) {
      alert('Войдите чтобы ставить лайки!')
      router.push('/login')
      return
    }

    setLoading(true)

    try {
      // Toggle: если тот же тип - убираем, иначе ставим новый
      const newType = userLike === type ? 0 : type
      
      const res = await fetch('http://localhost:8080/api/like', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          video_id: videoId,
          like_type: newType
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Ошибка')
      }

      // Обновляем ТОЛЬКО после успешного ответа сервера
      setLikes(data.likes)
      setDislikes(data.dislikes)
      setUserLike(data.user_like)
    } catch (err: any) {
      console.error(err)
      alert(err.message || 'Ошибка при сохранении лайка')
    } finally {
      setLoading(false)
    }
  }

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
    return num.toString()
  }

  return (
    <div className="flex items-center gap-2">
      <button
        onClick={() => handleLike(1)}
        disabled={loading}
        className={`flex items-center gap-2 px-4 py-2 rounded-full border transition-all ${
          userLike === 1
            ? 'bg-[#FF6B6B] border-[#FF6B6B] text-white glow-coral'
            : 'bg-[#F5F5F5] border-[#E0E0E0] text-[#1A1A1A] hover:bg-[#E0E0E0]'
        } ${!isAuthorized ? 'opacity-50 cursor-not-allowed' : ''}`}
        title={!isAuthorized ? 'Войдите чтобы лайкать' : ''}
      >
        <svg className="w-5 h-5" fill={userLike === 1 ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
        </svg>
        <span className="text-sm font-medium">{formatNumber(likes)}</span>
      </button>

      <button
        onClick={() => handleLike(-1)}
        disabled={loading}
        className={`flex items-center gap-2 px-4 py-2 rounded-full border transition-all ${
          userLike === -1
            ? 'bg-[#1A1A1A] border-[#1A1A1A] text-white'
            : 'bg-[#F5F5F5] border-[#E0E0E0] text-[#1A1A1A] hover:bg-[#E0E0E0]'
        } ${!isAuthorized ? 'opacity-50 cursor-not-allowed' : ''}`}
        title={!isAuthorized ? 'Войдите чтобы дизлайкать' : ''}
      >
        <svg className="w-5 h-5" fill={userLike === -1 ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14H5.236a2 2 0 01-1.789-2.894l3.5-7A2 2 0 018.736 3h4.018a2 2 0 01.485.06l3.76.94m-7 10v5a2 2 0 002 2h.096c.5 0-.905-.405.905-.904 0-.715.211-1.413.608-2.008L17 13V4m-7 10h2m5-10h2a2 2 0 012 2v6a2 2 0 01-2 2h-2.5" />
        </svg>
        <span className="text-sm font-medium">{formatNumber(dislikes)}</span>
      </button>
    </div>
  )
}
