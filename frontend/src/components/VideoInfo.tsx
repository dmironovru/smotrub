'use client'

import { useState, useEffect, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import LikeButton from './LikeButton'
import ViewsTracker from './ViewsTracker'
import SubscribeButton from './SubscribeButton'

interface Video {
  id: number
  user_id: number
  username: string
  title: string
  description: string
  views: number
  likes: number
  dislikes: number
  tags: string[] | null
}

interface Props {
  video: Video
}

function formatNumber(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
  return num.toString()
}

export default function VideoInfo({ video }: Props) {
  const router = useRouter()
  const [currentViews, setCurrentViews] = useState(video.views)
  const [currentUserId, setCurrentUserId] = useState<number | null>(null)
  const [subscribersCount, setSubscribersCount] = useState(0)
  const [savedLater, setSavedLater] = useState(false)
  const tags = video.tags || []

  // Функция для получения количества подписчиков
  const fetchSubscribersCount = useCallback(async () => {
    try {
      const res = await fetch(`/api/users/${video.user_id}`)
      if (res.ok) {
        const data = await res.json()
        setSubscribersCount(data.subscribers || 0)
      }
    } catch (err) {
      console.error('Error fetching subscribers:', err)
    }
  }, [video.user_id])

  useEffect(() => {
    const userStr = localStorage.getItem('user')
    if (userStr) {
      try {
        const user = JSON.parse(userStr)
        setCurrentUserId(user.id)
      } catch {
        setCurrentUserId(null)
      }
    }

    const token = localStorage.getItem('token')
    if (token) {
      fetch(`/api/watch-later/check/${video.id}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      })
        .then(res => (res.ok ? res.json() : null))
        .then(data => setSavedLater(!!data?.saved))
        .catch(() => setSavedLater(false))
    }

    // Получаем реальное количество подписчиков автора
    fetchSubscribersCount()
  }, [video.id, video.user_id, fetchSubscribersCount])

  const handleProfileClick = () => {
    router.push(`/profile/${video.user_id}`)
  }

  const handleViewsUpdate = (newViews: number) => {
    setCurrentViews(newViews)
  }

  const getInitial = () => {
    if (!video.username) return '?'
    return video.username[0].toUpperCase()
  }

  // Обновляем количество подписчиков после подписки/отписки
  const handleSubscriptionChange = () => {
    fetchSubscribersCount()
  }

  const toggleWatchLater = async () => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/login')
      return
    }

    try {
      const res = await fetch(savedLater ? `/api/watch-later/${video.id}` : '/api/watch-later', {
        method: savedLater ? 'DELETE' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: savedLater ? undefined : JSON.stringify({ video_id: video.id }),
      })
      if (res.ok) {
        setSavedLater(!savedLater)
      }
    } catch (err) {
      console.error('Error updating watch later:', err)
    }
  }

  return (
    <div className="mt-4">
      <ViewsTracker videoId={video.id} onViewsUpdate={handleViewsUpdate} />
      
      <h1 className="text-xl font-bold text-[#1A1A1A]">{video.title || 'Без названия'}</h1>
      
      <div className="flex items-center justify-between mt-4 pb-4 border-b border-[#E0E0E0] flex-wrap gap-4">
        <div className="flex items-center gap-4">
          <button onClick={handleProfileClick} className="hover:opacity-80 transition-opacity">
            <div className="w-10 h-10 bg-gradient-to-br from-[#FF6B6B] to-[#FF5252] rounded-full flex items-center justify-center text-white font-bold">
              <span>{getInitial()}</span>
            </div>
          </button>
          <div>
            <button onClick={handleProfileClick} className="font-semibold text-[#1A1A1A] hover:text-[#FF6B6B] transition-colors text-left">
              {video.username || 'Unknown'}
            </button>
            <p className="text-gray-500 text-xs">{formatNumber(subscribersCount)} подписчиков</p>
          </div>
          <SubscribeButton 
            authorId={video.user_id}
            currentUserId={currentUserId}
            initialSubscribed={false}
            onSubscriptionChange={handleSubscriptionChange}
          />
        </div>

        <div className="flex items-center gap-4">
          <LikeButton 
            videoId={video.id}
            initialLikes={video.likes || 0}
            initialDislikes={video.dislikes || 0}
            initialUserLike={0}
          />
          
          <button
            onClick={toggleWatchLater}
            className="px-3 py-2 rounded-full text-sm font-medium bg-[#F5F5F5] text-[#1A1A1A] border border-[#E0E0E0] hover:bg-[#E0E0E0] transition-colors"
          >
            {savedLater ? '✓ В списке' : '⏰ Смотреть позже'}
          </button>

          <div className="flex items-center gap-2 text-gray-500 text-sm px-4 py-2 bg-[#F5F5F5] rounded-full">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            <span className="font-medium">{formatNumber(currentViews)} просмотров</span>
          </div>
        </div>
      </div>

      <div className="mt-4 p-4 bg-[#F5F5F5] rounded-xl border border-[#E0E0E0]">
        <p className="text-sm text-gray-600">
          <span className="font-semibold text-[#1A1A1A]">{formatNumber(currentViews)} просмотров</span>
          {' • '}
          <span>Сегодня</span>
        </p>
        <p className="mt-2 text-sm whitespace-pre-wrap text-[#1A1A1A]">{video.description || 'Нет описания'}</p>
        
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4">
            {tags.map((tag, i) => (
              <span key={i} className="px-3 py-1 bg-white border border-[#E0E0E0] rounded-full text-xs hover:border-[#FF6B6B] transition-colors cursor-pointer text-gray-600">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
