'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'

interface Video {
  id: number
  user_id: number
  username: string
  title: string
  thumbnail: string
  duration: number
  views: number
  likes: number
  is_short: boolean
}

interface Props {
  video: Video
}

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60)
  const secs = seconds % 60
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

function formatViews(views: number): string {
  if (views >= 1000000) return `${(views / 1000000).toFixed(1)}M`
  if (views >= 1000) return `${(views / 1000).toFixed(1)}K`
  return views.toString()
}

export default function VideoCard({ video }: Props) {
  const router = useRouter()
  const videoUrl = `http://localhost:8080${video.thumbnail}`

  const handleProfileClick = (e: React.MouseEvent, userId: number) => {
    e.preventDefault()
    e.stopPropagation()
    router.push(`/profile/${userId}`)
  }

  return (
    <Link href={`/video/${video.id}`} className="group">
      <div className={`relative bg-black rounded-xl overflow-hidden border border-[#E0E0E0] shadow-soft hover:shadow-hover transition-all ${
        video.is_short ? 'aspect-[9/16]' : 'aspect-video'
      }`}>
        <video
          src={videoUrl}
          className="w-full h-full object-cover"
          preload="metadata"
          muted
        />
        <div className="absolute bottom-2 right-2 px-2 py-1 bg-black/80 rounded-lg text-xs text-white">
          {formatDuration(video.duration)}
        </div>
        {video.is_short && (
          <div className="absolute top-2 left-2 px-2 py-1 bg-[#FF6B6B] rounded-lg text-xs font-bold text-white">
            SHORTS
          </div>
        )}
      </div>
      <div className="mt-3 flex gap-3">
        <button 
          onClick={(e) => handleProfileClick(e, video.user_id)}
          className="flex-shrink-0 hover:opacity-80 transition-opacity"
        >
          <div className="w-10 h-10 bg-gradient-to-br from-[#FF6B6B] to-[#FF5252] rounded-full flex items-center justify-center text-white font-bold">
            <span className="text-sm">{video.username[0].toUpperCase()}</span>
          </div>
        </button>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm line-clamp-2 group-hover:text-[#FF6B6B] transition-colors text-[#1A1A1A]">
            {video.title}
          </h3>
          <button 
            onClick={(e) => handleProfileClick(e, video.user_id)}
            className="text-gray-500 text-xs mt-1 hover:text-[#FF6B6B] transition-colors text-left"
          >
            {video.username}
          </button>
          <p className="text-gray-500 text-xs">
            {formatViews(video.views)} просмотров • {video.likes} 👍
          </p>
        </div>
      </div>
    </Link>
  )
}
