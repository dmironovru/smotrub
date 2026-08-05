'use client'

import Link from 'next/link'

interface Video {
  id: number
  username: string
  title: string
  thumbnail: string
  duration: number
  views: number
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

export default function RelatedVideos({ video }: Props) {
  const videoUrl = `http://localhost:8080${video.thumbnail}`

  return (
    <Link href={`/video/${video.id}`} className="flex gap-3 group">
      <div className="relative w-40 aspect-video bg-black rounded-lg flex-shrink-0 overflow-hidden border border-[#E0E0E0]">
        <video
          src={videoUrl}
          className="w-full h-full object-cover"
          preload="metadata"
          muted
        />
        <div className="absolute bottom-1 right-1 px-1 py-0.5 bg-black/80 rounded text-xs text-white">
          {formatDuration(video.duration)}
        </div>
      </div>
      <div className="flex-1 min-w-0">
        <h3 className="font-semibold text-sm line-clamp-2 group-hover:text-[#FF6B6B] transition-colors text-[#1A1A1A]">
          {video.title}
        </h3>
        <p className="text-gray-500 text-xs mt-1">{video.username}</p>
        <p className="text-gray-500 text-xs">{formatViews(video.views)} просмотров</p>
      </div>
    </Link>
  )
}
