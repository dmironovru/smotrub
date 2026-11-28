'use client'

import { useEffect, useState, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import ShortsActions from '@/components/ShortsActions'
import SubscribeButton from '@/components/SubscribeButton'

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
  const router = useRouter()
  const [shorts, setShorts] = useState<Video[]>([])
  const [loading, setLoading] = useState(true)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isMuted, setIsMuted] = useState(true)
  const [currentUserId, setCurrentUserId] = useState<number | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([])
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

    fetch('/api/videos/shorts')
      .then(res => res.json())
      .then(data => {
        setShorts(Array.isArray(data) ? data : [])
        setLoading(false)
      })
      .catch(err => {
        console.error(err)
        setShorts([])
        setLoading(false)
      })
  }, [])

  useEffect(() => {
    if (shorts.length > 0 && shorts[currentIndex]) {
      fetch(`/api/users/${shorts[currentIndex].user_id}`)
        .then(res => res.json())
        .then(data => {
          setSubscribersCount(data.subscribers || 0)
        })
        .catch(err => console.error('Error fetching subscribers:', err))
    }
  }, [currentIndex, shorts])

  const handleVideoEnd = useCallback((index: number) => {
    if (index < shorts.length - 1) {
      setCurrentIndex(index + 1)
      setTimeout(() => {
        videoRefs.current[index + 1]?.play().catch(err => console.log('Play error:', err))
      }, 100)
    }
  }, [shorts.length])

  const handleScroll = useCallback(() => {
    if (containerRef.current) {
      const containerTop = containerRef.current.getBoundingClientRect().top
      const itemHeight = window.innerHeight - 64

      const children = Array.from(containerRef.current.children)
      for (let i = 0; i < children.length; i++) {
        const childTop = children[i].getBoundingClientRect().top - containerTop
        if (Math.abs(childTop) < itemHeight / 3) {
          if (currentIndex !== i) {
            setCurrentIndex(i)
            videoRefs.current.forEach((video, idx) => {
              if (idx !== i && video) {
                video.pause()
              }
            })
            setTimeout(() => {
              videoRefs.current[i]?.play().catch(err => console.log('Play error:', err))
            }, 100)
          }
          break
        }
      }
    }
  }, [currentIndex])

  useEffect(() => {
    const currentVideo = videoRefs.current[currentIndex]
    if (currentVideo) {
      currentVideo.play()
        .then(() => console.log('Playing:', currentIndex))
        .catch(err => {
          console.log('Autoplay prevented (expected):', err.message)
        })
    }
  }, [currentIndex])

  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (e.deltaY > 50) {
        if (currentIndex < shorts.length - 1) {
          setCurrentIndex(prev => prev + 1)
        }
      } else if (e.deltaY < -50) {
        if (currentIndex > 0) {
          setCurrentIndex(prev => prev - 1)
        }
      }
    }

    window.addEventListener('wheel', handleWheel, { passive: true })
    return () => window.removeEventListener('wheel', handleWheel)
  }, [currentIndex, shorts.length])

  const handleSubscriptionChange = () => {
    if (shorts[currentIndex]) {
      fetch(`/api/users/${shorts[currentIndex].user_id}`)
        .then(res => res.json())
        .then(data => {
          setSubscribersCount(data.subscribers || 0)
        })
        .catch(err => console.error('Error refreshing subscribers:', err))
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] text-[#1A1A1A]">
        <div className="flex justify-center items-center h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FF6B6B]" />
        </div>
      </div>
    )
  }

  if (shorts.length === 0) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] text-[#1A1A1A]">
        <div className="flex flex-col items-center justify-center h-screen">
          <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          <p className="text-gray-400 text-lg">Нет Shorts</p>
          <button
            onClick={() => router.push('/')}
            className="mt-4 px-6 py-3 bg-[#FF6B6B] text-white font-semibold rounded-xl hover:bg-[#FF5252]"
          >
            На главную
          </button>
        </div>
      </div>
    )
  }

  const currentShort = shorts[currentIndex]

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#1A1A1A]">
      <main className="fixed top-16 left-0 right-0 bottom-0 overflow-hidden">
        <div
          ref={containerRef}
          className="h-full overflow-y-scroll snap-y snap-mandatory scroll-smooth"
          onScroll={handleScroll}
        >
          {shorts.map((short, index) => (
            <div
              key={short.id}
              className="relative h-full w-full snap-start flex items-center justify-center bg-[#FAFAFA]"
            >
              <video
                ref={el => { videoRefs.current[index] = el }}
                src={short.file_path}
                className="h-full w-auto object-contain"
                playsInline
                muted={isMuted}
                onClick={() => {
                  const video = videoRefs.current[index]
                  if (video) {
                    if (video.paused) {
                      video.play().catch(err => console.log('Play error:', err))
                    } else {
                      video.pause()
                    }
                  }
                }}
                onEnded={() => handleVideoEnd(index)}
                onLoadedMetadata={() => {
                  const handleFirstInteraction = () => {
                    setIsMuted(false)
                    videoRefs.current[currentIndex]?.play().catch(err => console.log('Play error:', err))
                    document.removeEventListener('click', handleFirstInteraction)
                    document.removeEventListener('keydown', handleFirstInteraction)
                  }
                  document.addEventListener('click', handleFirstInteraction, { once: true })
                  document.addEventListener('keydown', handleFirstInteraction, { once: true })
                }}
              />

              <button
                onClick={(e) => {
                  e.stopPropagation()
                  setIsMuted(!isMuted)
                  const video = videoRefs.current[currentIndex]
                  if (video) {
                    video.muted = !isMuted
                  }
                }}
                className="absolute top-20 right-6 p-3 bg-white/80 backdrop-blur-sm rounded-full z-30 shadow-md"
              >
                {isMuted ? (
                  <svg className="w-6 h-6 text-[#1A1A1A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
                  </svg>
                ) : (
                  <svg className="w-6 h-6 text-[#1A1A1A]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
                  </svg>
                )}
              </button>

              <div className="absolute bottom-0 left-0 right-0 p-6 bg-gradient-to-t from-white/95 via-white/60 to-transparent pointer-events-none">
                <div className="max-w-md ml-auto">
                  <div className="flex items-center gap-3 mb-4 pointer-events-auto">
                    <div
                      onClick={() => router.push(`/profile/${short.user_id}`)}
                      className="w-12 h-12 bg-gradient-to-br from-[#FF6B6B] to-[#FF5252] rounded-full flex items-center justify-center text-white font-bold cursor-pointer"
                    >
                      {short.username ? short.username[0].toUpperCase() : '?'}
                    </div>
                    <span
                      className="text-[#1A1A1A] font-semibold text-lg cursor-pointer hover:text-[#FF6B6B] transition-colors"
                      onClick={() => router.push(`/profile/${short.user_id}`)}
                    >
                      @{short.username || 'Unknown'}
                    </span>
                    {index === currentIndex && subscribersCount > 0 && (
                      <span className="text-xs text-gray-500">
                        {subscribersCount.toLocaleString('ru-RU')} подписчиков
                      </span>
                    )}
                    <div onClick={(e) => e.stopPropagation()}>
                      <SubscribeButton 
                        authorId={short.user_id}
                        currentUserId={currentUserId}
                        initialSubscribed={false}
                        onSubscriptionChange={handleSubscriptionChange}
                      />
                    </div>
                  </div>

                  <h2 className="text-[#1A1A1A] text-xl font-bold mb-2">{short.title}</h2>
                  <p className="text-gray-600 text-sm mb-4">{short.description}</p>

                  {short.tags && short.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      {short.tags.map(tag => (
                        <span key={tag} className="text-gray-500 text-sm">#{tag}</span>
                      ))}
                    </div>
                  )}

                  <ShortsActions
                    videoId={short.id}
                    initialLikes={short.likes}
                    initialDislikes={short.dislikes}
                  />
                </div>
              </div>

              <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col gap-2 z-20">
                {shorts.map((_, i) => (
                  <div
                    key={i}
                    className={`w-1 rounded-full transition-all ${
                      i === currentIndex ? 'h-8 bg-[#FF6B6B]' : 'h-2 bg-gray-300'
                    }`}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  )
}
