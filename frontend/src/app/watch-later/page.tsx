'use client'

import { useEffect, useState } from 'react'
import VideoCard from '@/components/VideoCard'
import { useStoredToken } from '@/lib/authStore'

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
  tags: string[]
}

export default function WatchLaterPage() {
  const token = useStoredToken()
  const [videos, setVideos] = useState<Video[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const load = async () => {
      if (!token) {
        setLoading(false)
        return
      }

      try {
        const res = await fetch('/api/watch-later', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
        const data = await res.json()
        setVideos(Array.isArray(data) ? data : [])
      } catch (err) {
        console.error('Error fetching watch later:', err)
        setVideos([])
      } finally {
        setLoading(false)
      }
    }
    void load()
  }, [token])

  if (loading) {
    return (
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FF6B6B]" />
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6 text-[#1A1A1A] flex items-center gap-2">
        <span className="text-2xl">⏰</span> Смотреть позже
      </h1>

      {videos.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-center">
          <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="text-gray-500 text-lg">Нет видео в списке</p>
          <p className="text-gray-400 text-sm">Добавляйте видео, чтобы посмотреть их позже</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {videos.map(video => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      )}
    </div>
  )
}
