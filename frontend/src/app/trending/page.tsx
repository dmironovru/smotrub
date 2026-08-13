'use client'

import { useEffect, useState } from 'react'
import VideoCard from '@/components/VideoCard'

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

export default function TrendingPage() {
  const [videos, setVideos] = useState<Video[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('http://localhost:8080/api/trending')
      .then(res => res.json())
      .then(data => {
        setVideos(Array.isArray(data) ? data : [])
        setLoading(false)
      })
      .catch(err => {
        console.error('Error fetching trending:', err)
        setVideos([])
        setLoading(false)
      })
  }, [])

  // Разделяем на видео и шортсы
  const regularVideos = videos.filter(v => !v.is_short)
  const shortsVideos = videos.filter(v => v.is_short)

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
        <span className="text-2xl">🔥</span> Тренды
      </h1>

      {videos.length === 0 ? (
        <div className="flex flex-col items-center justify-center h-64 text-center">
          <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
          <p className="text-gray-500 text-lg">Нет трендов за последние 7 дней</p>
          <p className="text-gray-400 text-sm">Загрузите видео, чтобы они появились здесь</p>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Обычные видео */}
          {regularVideos.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold mb-4 text-[#1A1A1A] flex items-center gap-2">
                <svg className="w-5 h-5 text-[#FF6B6B]" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
                Видео ({regularVideos.length})
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {regularVideos.map(video => (
                  <VideoCard key={video.id} video={video} />
                ))}
              </div>
            </section>
          )}

          {/* Шортсы */}
          {shortsVideos.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold mb-4 text-[#1A1A1A] flex items-center gap-2">
                <svg className="w-5 h-5 text-[#FF6B6B]" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M17.77 10.32l-1.2-.5L18 9.06a3.74 3.74 0 00-3.5-6.62L6 5.22a3.74 3.74 0 00.36 7.4l1.2.5L6.23 14a3.74 3.74 0 003.5 6.62l8.5-2.78a3.74 3.74 0 00-.36-7.4z"/>
                </svg>
                Shorts ({shortsVideos.length})
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {shortsVideos.map(short => (
                  <div key={short.id} className="flex justify-center">
                    <VideoCard video={short} />
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  )
}
