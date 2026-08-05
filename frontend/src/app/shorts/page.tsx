'use client'

import { useEffect, useState } from 'react'
import Header from '@/components/Header'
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
  dislikes: number
  is_short: boolean
  tags: string[]
}

export default function ShortsPage() {
  const [shorts, setShorts] = useState<Video[]>([])
  const [loading, setLoading] = useState(true)
  const [currentIndex, setCurrentIndex] = useState(0)

  useEffect(() => {
    fetch('http://localhost:8080/api/videos/shorts')
      .then(res => res.json())
      .then(data => {
        console.log('Shorts loaded:', data?.length || 0)
        setShorts(data || [])
        setLoading(false)
      })
      .catch(err => {
        console.error(err)
        setShorts([])
        setLoading(false)
      })
  }, [])

  const handleNext = () => {
    console.log('Next clicked', currentIndex, shorts.length)
    if (shorts.length === 0) return
    if (currentIndex < shorts.length - 1) {
      setCurrentIndex(prev => prev + 1)
    } else {
      setCurrentIndex(0)
    }
  }

  const handlePrev = () => {
    console.log('Prev clicked', currentIndex)
    if (shorts.length === 0) return
    if (currentIndex > 0) {
      setCurrentIndex(prev => prev - 1)
    } else {
      setCurrentIndex(shorts.length - 1)
    }
  }

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (e.deltaY > 0) {
        handleNext()
      } else {
        handlePrev()
      }
    }

    window.addEventListener('wheel', handleWheel, { passive: true })
    return () => window.removeEventListener('wheel', handleWheel)
  }, [currentIndex, shorts.length])

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] text-[#1A1A1A]">
        <Header />
        <div className="flex justify-center items-center h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FF6B6B]"></div>
        </div>
      </div>
    )
  }

  if (shorts.length === 0) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] text-[#1A1A1A]">
        <Header />
        <div className="flex flex-col items-center justify-center h-screen">
          <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          <p className="text-gray-500 text-lg">Нет Shorts</p>
          <p className="text-gray-400 text-sm mt-2">Загрузите вертикальные видео</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#1A1A1A]">
      <Header />
      <main className="pt-20 h-[calc(100vh-80px)] flex items-center justify-center">
        {/* Контейнер с правильным соотношением для Shorts - вертикальный */}
        <div className="relative w-full max-w-md h-[calc(100%-2rem)] mx-4">
          <ShortCard 
            key={shorts[currentIndex].id}
            video={shorts[currentIndex]} 
            onNext={handleNext}
            onPrev={handlePrev}
            isLast={currentIndex === shorts.length - 1}
            isFirst={currentIndex === 0}
          />
          
          <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col gap-2 z-20">
            {shorts.map((_, i) => (
              <div
                key={i}
                className={`w-1 h-8 rounded-full transition-colors ${
                  i === currentIndex ? 'bg-[#FF6B6B]' : 'bg-[#E0E0E0]'
                }`}
              />
            ))}
          </div>

          <button
            onClick={handlePrev}
            className="absolute top-4 left-1/2 -translate-x-1/2 p-3 bg-[#F5F5F5] rounded-full hover:bg-[#E0E0E0] border border-[#E0E0E0] z-20"
          >
            <svg className="w-6 h-6 text-[#1A1A1A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
            </svg>
          </button>
          <button
            onClick={handleNext}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 p-3 bg-[#F5F5F5] rounded-full hover:bg-[#E0E0E0] border border-[#E0E0E0] z-20"
          >
            <svg className="w-6 h-6 text-[#1A1A1A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>
      </main>
    </div>
  )
}
