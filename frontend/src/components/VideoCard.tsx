'use client'

import Image from 'next/image'
import { useRouter } from 'next/navigation'
import VideoMenu from './VideoMenu'

interface VideoCardProps {
  video: {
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
    tags?: string[] | null
  }
  onDelete?: () => void
}

export default function VideoCard({ video, onDelete }: VideoCardProps) {
  const router = useRouter()

  const getInitials = (username: string) => {
    if (!username) return '?'
    return username[0].toUpperCase()
  }

  const formatViews = (views: number) => {
    if (views >= 1000000) return (views / 1000000).toFixed(1) + 'M'
    if (views >= 1000) return (views / 1000).toFixed(1) + 'K'
    return views.toString()
  }

  return (
    <div className="relative group">
      {/* Кнопка меню (три точки) — в правом верхнем углу */}
      <div className="absolute top-2 right-2 z-10">
        <VideoMenu videoId={video.id} onDelete={onDelete} />
      </div>

      <div
        className="cursor-pointer"
        onClick={() => router.push(`/video/${video.id}`)}
      >
        <div
          className={`relative rounded-xl overflow-hidden bg-[#F5F5F5] ${
            video.is_short ? 'aspect-[9/16] max-w-[180px] mx-auto' : 'aspect-video'
          }`}
        >
          {video.thumbnail ? (
            <Image
              src={video.thumbnail}
              alt={video.title}
              fill
              unoptimized
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              className="object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-[#FF6B6B]/20 to-[#FF5252]/20 flex items-center justify-center">
              <svg className="w-12 h-12 text-[#FF6B6B]/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
          )}
          {!video.is_short && (
            <div className="absolute bottom-2 right-2 bg-black/80 text-white text-xs px-2 py-1 rounded">
              {Math.floor(video.duration / 60)}:{String(video.duration % 60).padStart(2, '0')}
            </div>
          )}
        </div>

        <div className={`mt-3 flex gap-3 ${video.is_short ? 'flex-col items-center' : ''}`}>
          <button
            onClick={(e) => {
              e.stopPropagation()
              router.push(`/profile/${video.user_id}`)
            }}
            className="flex-shrink-0"
          >
            <div className="w-10 h-10 bg-gradient-to-br from-[#FF6B6B] to-[#FF5252] rounded-full flex items-center justify-center text-white font-bold">
              <span className="text-sm">{getInitials(video.username)}</span>
            </div>
          </button>
          <div className={`flex-1 min-w-0 ${video.is_short ? 'text-center' : ''}`}>
            <h3 className="text-sm font-medium text-[#1A1A1A] line-clamp-2 group-hover:text-[#FF6B6B] transition-colors">
              {video.title || 'Без названия'}
            </h3>
            <p className="text-xs text-gray-500 mt-1">{video.username || 'Unknown'}</p>
            <div className="flex items-center gap-1 text-xs text-gray-500 mt-1">
              <span>{formatViews(video.views || 0)} просмотров</span>
            </div>
            {video.tags && video.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {video.tags.slice(0, 3).map((tag) => (
                  <span key={tag} className="text-xs bg-[#F5F5F5] text-gray-600 px-2 py-0.5 rounded">
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}