'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Header from '@/components/Header'
import VideoCard from '@/components/VideoCard'
import ShortCard from '@/components/ShortCard'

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

export default function HomePage() {
  const [videos, setVideos] = useState<Video[]>([])
  const [shorts, setShorts] = useState<Video[]>([])
  const [displayShorts, setDisplayShorts] = useState<Video[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetch('http://localhost:8080/api/videos').then(res => res.json()),
      fetch('http://localhost:8080/api/videos/shorts').then(res => res.json())
    ])
      .then(([videosData, shortsData]) => {
        setVideos(Array.isArray(videosData) ? videosData : [])
        setShorts(Array.isArray(shortsData) ? shortsData : [])
        
        // Перемешиваем и берём максимум 5 случайных Shorts
        const shuffled = [...shortsData].sort(() => Math.random() - 0.5)
        setDisplayShorts(shuffled.slice(0, 5))
        
        setLoading(false)
      })
      .catch((err) => {
        console.error(err)
        setVideos([])
        setShorts([])
        setDisplayShorts([])
        setLoading(false)
      })
  }, [])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA]">
        <Header />
        <div className="flex justify-center items-center h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FF6B6B]"></div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <Header />
      <main className="pt-20 px-4">
        <div className="max-w-7xl mx-auto">
          {/* Shorts секция — 1 ряд, адаптивно */}
          {displayShorts.length > 0 && (
            <section className="mb-12">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-2xl font-bold text-[#1A1A1A] flex items-center gap-2">
                  <svg className="w-6 h-6 text-[#FF6B6B]" fill="currentColor" viewBox="0 0 24 24">
                    <path d="M17.77 10.32l-1.2-.5L18 9.06a3.74 3.74 0 00-3.5-6.62L6 5.22a3.74 3.74 0 00.36 7.4l1.2.5L6.23 14a3.74 3.74 0 003.5 6.62l8.5-2.78a3.74 3.74 0 00-.36-7.4z"/>
                  </svg>
                  Shorts
                </h2>
                <Link 
                  href="/shorts"
                  className="text-[#FF6B6B] font-semibold hover:underline flex items-center gap-1"
                >
                  Смотреть все
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </Link>
              </div>
              
              {/* СЕТКА — 1 ряд, адаптивно (2-5 колонок) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {displayShorts.map(short => (
                  <div key={short.id} className="flex justify-center">
                    <ShortCard video={short} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Обычные видео */}
          {videos.length > 0 && (
            <section>
              <h2 className="text-2xl font-bold mb-6 text-[#1A1A1A] flex items-center gap-2">
                <svg className="w-6 h-6 text-[#FF6B6B]" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
                Видео
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {videos.map(video => (
                  <VideoCard key={video.id} video={video} />
                ))}
              </div>
            </section>
          )}

          {videos.length === 0 && displayShorts.length === 0 && (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              <p className="text-gray-500 text-lg">Видео пока нет</p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}