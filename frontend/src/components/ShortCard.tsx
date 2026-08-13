'use client'

import { useRouter } from 'next/navigation'
import SubscribeButton from './SubscribeButton'
import { useState, useEffect } from 'react'

interface Video {
  id: number
  user_id: number
  username: string
  title: string
  description: string
  file_path: string
  thumbnail: string
  duration: number
  views: number
  likes: number
  is_short: boolean
  tags: string[] | null
}

interface Props {
  video: Video
}

export default function ShortCard({ video }: Props) {
  const router = useRouter()
  const tags = video.tags || []
  const [currentUserId, setCurrentUserId] = useState<number | null>(null)
  const [subscribersCount, setSubscribersCount] = useState(0)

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

    // Получаем количество подписчиков автора
    fetchSubscribers()
  }, [video.user_id])

  const fetchSubscribers = async () => {
    try {
      const res = await fetch(`http://localhost:8080/api/users/${video.user_id}`)
      if (res.ok) {
        const data = await res.json()
        setSubscribersCount(data.subscribers || 0)
      }
    } catch (err) {
      console.error('Error fetching subscribers:', err)
    }
  }

  const handleClick = () => {
    router.push(`/video/${video.id}`)
  }

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const hasThumbnail = video.thumbnail && video.thumbnail.length > 0

  const handleSubscriptionChange = () => {
    fetchSubscribers()
  }

  // Останавливаем распространение клика на родительский элемент
  const handleButtonClick = (e: React.MouseEvent) => {
    e.stopPropagation()
  }

  return (
    <div
      onClick={handleClick}
      className="relative bg-[#1A1A1A] rounded-xl overflow-hidden cursor-pointer group hover:scale-105 transition-transform flex-shrink-0"
      style={{ 
        width: '180px', 
        height: '320px',
        minWidth: '180px'
      }}
    >
      {/* Thumbnail */}
      {hasThumbnail ? (
        <img
          src={`http://localhost:8080${video.thumbnail}`}
          alt={video.title}
          className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          style={{ backgroundColor: '#333' }}
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#2D2D2D] to-[#1A1A1A] flex items-center justify-center">
          <svg className="w-12 h-12 text-white/20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
        </div>
      )}

      {/* Градиент поверх обложки */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

      {/* Контент поверх обложки */}
      <div className="absolute inset-0 p-3 flex flex-col justify-end">
        {/* Shorts иконка */}
        <div className="absolute top-2 right-2 bg-black/60 backdrop-blur-sm rounded-full p-1.5">
          <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 24 24">
            <path d="M17.77 10.32l-1.2-.5L18 9.06a3.74 3.74 0 00-3.5-6.62L6 5.22a3.74 3.74 0 00.36 7.4l1.2.5L6.23 14a3.74 3.74 0 003.5 6.62l8.5-2.78a3.74 3.74 0 00-.36-7.4z"/>
          </svg>
        </div>

        {/* Длительность */}
        <div className="absolute top-2 left-2 bg-black/80 backdrop-blur-sm rounded px-2 py-1">
          <span className="text-xs text-white font-medium">{formatDuration(video.duration)}</span>
        </div>

        {/* Информация */}
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-gradient-to-br from-[#FF6B6B] to-[#FF5252] rounded-full flex items-center justify-center text-white text-xs font-bold">
              {video.username ? video.username[0].toUpperCase() : '?'}
            </div>
            <span className="text-xs text-white/90 truncate">{video.username || 'Unknown'}</span>
          </div>

          <h3 className="text-sm font-semibold text-white line-clamp-2">{video.title || 'Без названия'}</h3>

          {/* Кнопка подписки — с остановкой распространения клика */}
          <div onClick={handleButtonClick} className="mt-1">
            <SubscribeButton 
              authorId={video.user_id}
              currentUserId={currentUserId}
              initialSubscribed={false}
              initialSubscribersCount={subscribersCount}
              onSubscriptionChange={handleSubscriptionChange}
            />
          </div>

          {tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {tags.slice(0, 3).map((tag, i) => (
                <span key={i} className="text-xs text-white/80">#{tag}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Hover эффект */}
      <div className="absolute inset-0 bg-[#FF6B6B]/20 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
    </div>
  )
}
