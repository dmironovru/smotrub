'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'

interface RelatedVideo {
  id: number
  title: string
  thumbnail: string
  views: number
  username: string
}

interface Props {
  videoId: number
  tags: string[]
}

export default function RelatedVideos({ videoId, tags }: Props) {
  const [videos, setVideos] = useState<RelatedVideo[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchRelated = async () => {
      try {
        const tagsParam = tags.join(',')
        const res = await fetch(`http://localhost:8080/api/recommendations?tags=${encodeURIComponent(tagsParam)}`)
        const data = await res.json()
        setVideos(Array.isArray(data) ? data.filter((v: any) => v.id !== videoId) : [])
      } catch (err) {
        console.error('Error fetching related videos:', err)
        setVideos([])
      } finally {
        setLoading(false)
      }
    }

    if (tags.length > 0) {
      fetchRelated()
    } else {
      setLoading(false)
    }
  }, [videoId, tags])

  if (loading) {
    return (
      <div className="space-y-4">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="flex gap-3 animate-pulse">
            <div className="w-40 h-24 bg-[#F5F5F5] rounded-xl" />
            <div className="flex-1 space-y-2">
              <div className="h-4 bg-[#F5F5F5] rounded w-3/4" />
              <div className="h-3 bg-[#F5F5F5] rounded w-1/2" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (videos.length === 0) {
    return (
      <div className="text-center py-8">
        <p className="text-gray-500 text-sm">Нет похожих видео</p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-[#1A1A1A]">Похожие видео</h3>
      {videos.map((video) => (
        <Link
          key={video.id}
          href={`/video/${video.id}`}
          className="flex gap-3 group"
        >
          <div className="w-40 h-24 bg-[#F5F5F5] rounded-xl overflow-hidden flex-shrink-0">
            <img
              src={video.thumbnail ? `http://localhost:8080${video.thumbnail}` : '/fallback-thumbnail.jpg'}
              alt={video.title || 'Видео'}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              onError={(e) => {
                e.currentTarget.src = '/fallback-thumbnail.jpg'
              }}
            />
          </div>
          <div className="flex-1 min-w-0">
            <h4 className="text-sm font-medium text-[#1A1A1A] line-clamp-2 group-hover:text-[#FF6B6B] transition-colors">
              {video.title || 'Без названия'}
            </h4>
            <p className="text-xs text-gray-500 mt-1">{video.username || 'Unknown'}</p>
            <p className="text-xs text-gray-400 mt-0.5">{video.views || 0} просмотров</p>
          </div>
        </Link>
      ))}
    </div>
  )
}