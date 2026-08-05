'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface Video {
  id: number
  user_id: number
  username: string
  title: string
  description: string
  file_path: string
  thumbnail: string
  duration: number
  likes: number
  tags: string[]
}

interface Props {
  video: Video
  onNext: () => void
  onPrev: () => void
  isLast: boolean
  isFirst: boolean
}

function formatNumber(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
  return num.toString()
}

export default function ShortCard({ video, onNext, onPrev, isLast, isFirst }: Props) {
  const router = useRouter()
  const [liked, setLiked] = useState(false)
  const [subscribed, setSubscribed] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  const videoUrl = `http://localhost:8080${video.file_path}`

  const handleProfileClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    router.push(`/profile/${video.user_id}`)
  }

  const toggleFullscreen = () => {
    if (!document.fullscreenElement && containerRef.current) {
      containerRef.current.requestFullscreen()
        .then(() => setIsFullscreen(true))
        .catch(err => console.error('Fullscreen error:', err))
    } else if (document.fullscreenElement) {
      document.exitFullscreen()
        .then(() => setIsFullscreen(false))
        .catch(err => console.error('Exit fullscreen error:', err))
    }
  }

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement)
    }
    document.addEventListener('fullscreenchange', handleFullscreenChange)
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange)
  }, [])

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.load()
      videoRef.current.play()
        .then(() => setIsPlaying(true))
        .catch(err => console.log('Autoplay prevented:', err))
    }
  }, [video.id])

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause()
        setIsPlaying(false)
      } else {
        videoRef.current.play().then(() => {
          setIsPlaying(true)
        }).catch(err => {
          console.error('Play error:', err)
        })
      }
    }
  }

  useEffect(() => {
    const vid = videoRef.current
    if (!vid) return

    const handleEnded = () => {
      onNext()
    }

    vid.addEventListener('ended', handleEnded)
    return () => vid.removeEventListener('ended', handleEnded)
  }, [onNext])

  return (
    <div 
      ref={containerRef} 
      className={`relative bg-black rounded-2xl overflow-hidden border border-[#E0E0E0] shadow-lg ${
        isFullscreen ? 'w-full h-full max-w-md mx-auto' : 'w-full h-full'
      }`}
    >
      <video
        ref={videoRef}
        src={videoUrl}
        className={`w-full h-full object-contain ${
          isFullscreen ? 'max-h-screen' : 'object-cover'
        }`}
        onClick={togglePlay}
        loop={false}
        playsInline
        preload="auto"
      />

      {/* Водяной знак */}
      <div className="absolute bottom-4 right-4 opacity-50 hover:opacity-100 transition-opacity z-20 pointer-events-none">
        <div className="flex items-center gap-1.5 bg-black/40 backdrop-blur-sm px-2.5 py-1 rounded-md">
          <div className="w-5 h-5 bg-[#FF6B6B] rounded flex items-center justify-center">
            <svg className="w-3 h-3 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z"/>
            </svg>
          </div>
          <span className="text-white text-[10px] font-bold">Smotrub</span>
        </div>
      </div>

      {!isPlaying && (
        <div 
          className="absolute inset-0 flex items-center justify-center bg-black/30 cursor-pointer z-10"
          onClick={togglePlay}
        >
          <div className="w-16 h-16 bg-[#FF6B6B] rounded-full flex items-center justify-center glow-coral hover:scale-110 transition-transform">
            <svg className="w-8 h-8 text-white ml-1" fill="currentColor" viewBox="0 0 24 24">
              <path d="M8 5v14l11-7z"/>
            </svg>
          </div>
        </div>
      )}

      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20 pointer-events-none" />

      <div className="absolute bottom-0 left-0 right-16 p-4 z-10">
        <div className="flex items-center gap-3 mb-3">
          <button onClick={handleProfileClick} className="hover:opacity-80 transition-opacity">
            <div className="w-10 h-10 bg-gradient-to-br from-[#FF6B6B] to-[#FF5252] rounded-full flex items-center justify-center text-white font-bold">
              <span>{video.username?.[0]?.toUpperCase() || 'U'}</span>
            </div>
          </button>
          <div className="flex-1">
            <button onClick={handleProfileClick} className="font-semibold text-sm text-white hover:text-[#FF6B6B] transition-colors text-left block">
              {video.username || 'Пользователь'}
            </button>
            <button
              onClick={() => setSubscribed(!subscribed)}
              className={`text-xs px-3 py-1 rounded-full transition-all mt-1.5 ${
                subscribed ? 'bg-white/20 text-white' : 'bg-[#FF6B6B] text-white glow-coral'
              }`}
            >
              {subscribed ? '✓ Вы подписаны' : 'Подписаться'}
            </button>
          </div>
        </div>
        <p className="text-sm line-clamp-2 text-white">{video.description}</p>
        {video.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-2">
            {video.tags.slice(0, 3).map((tag, i) => (
              <span key={i} className="text-xs text-white/80">#{tag}</span>
            ))}
          </div>
        )}
      </div>

      <div className="absolute right-0 bottom-20 flex flex-col items-center gap-4 p-3 z-10">
        <button onClick={() => setLiked(!liked)} className="flex flex-col items-center gap-1">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center backdrop-blur-xl border border-white/20 ${
            liked ? 'bg-[#FF6B6B] glow-coral' : 'bg-white/20'
          }`}>
            <svg className="w-6 h-6 text-white" fill={liked ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
            </svg>
          </div>
          <span className="text-xs text-white">{formatNumber(video.likes + (liked ? 1 : 0))}</span>
        </button>
        
        <button onClick={toggleFullscreen} className="flex flex-col items-center gap-1">
          <div className="w-12 h-12 bg-white/20 backdrop-blur-xl rounded-full flex items-center justify-center border border-white/20 hover:bg-white/30 transition-colors">
            {isFullscreen ? (
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 9V4.5M9 9H4.5M9 9L3.75 3.75M9 15v4.5M9 15H4.5M9 15l-5.25 5.25M15 9h4.5M15 9V4.5M15 9l5.25-5.25M15 15h4.5M15 15v4.5m0-4.5l5.25 5.25" />
              </svg>
            ) : (
              <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
              </svg>
            )}
          </div>
          <span className="text-xs text-white">Экран</span>
        </button>
      </div>
    </div>
  )
}
