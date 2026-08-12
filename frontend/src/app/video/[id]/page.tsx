'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Header from '@/components/Header'
import VideoPlayer from '@/components/VideoPlayer'
import VideoInfo from '@/components/VideoInfo'
import CommentsList from '@/components/CommentsList'
import VideoActions from '@/components/VideoActions'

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
  tags: string[] | null
}

export default function VideoPage() {
  const params = useParams()
  const router = useRouter()
  const videoId = params.id as string
  
  const [video, setVideo] = useState<Video | null>(null)
  const [related, setRelated] = useState<Video[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [videoRes, relatedRes] = await Promise.all([
          fetch(`http://localhost:8080/api/videos/${videoId}`, { cache: 'no-store' }),
          fetch('http://localhost:8080/api/recommendations', { cache: 'no-store' })
        ])
        
        const videoData = await videoRes.json()
        const relatedData = await relatedRes.json()
        
        if (!videoRes.ok || videoData.error) {
          setError('Видео не найдено или было удалено')
          setLoading(false)
          return
        }
        
        setVideo(videoData)
        setRelated(Array.isArray(relatedData) ? relatedData.slice(0, 5) : [])
        setLoading(false)
      } catch (err) {
        console.error(err)
        setError('Ошибка загрузки видео')
        setLoading(false)
      }
    }

    fetchData()
  }, [videoId])

  const handleDelete = () => {
    window.location.href = '/'
  }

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

  if (error || !video) {
    return (
      <div className="min-h-screen bg-[#FAFAFA]">
        <Header />
        <div className="flex flex-col items-center justify-center h-screen">
          <svg className="w-20 h-20 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          <p className="text-gray-500 text-lg mb-4">{error || 'Видео не найдено'}</p>
          <button 
            onClick={() => router.push('/')}
            className="px-6 py-3 bg-[#FF6B6B] text-white font-semibold rounded-xl hover:bg-[#FF5252]"
          >
            На главную
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <Header />
      <main className="pt-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Левая колонка - видео и инфо */}
            <div className="lg:col-span-2">
              <VideoPlayer video={video} />
              <VideoInfo video={video} />
              <VideoActions videoId={video.id} videoUserId={video.user_id} onDelete={handleDelete} />
              <CommentsList videoId={video.id} />
            </div>

            {/* Правая колонка - рекомендации */}
            <div className="lg:col-span-1">
              <h2 className="text-lg font-bold mb-4">Рекомендуемые</h2>
              <div className="space-y-4">
                {related.map(v => (
                  <div
                    key={v.id}
                    onClick={() => router.push(`/video/${v.id}`)}
                    className="flex gap-3 cursor-pointer group"
                  >
                    {/* Обложка — ПРАВИЛЬНЫЙ URL */}
                    <div className={`relative bg-[#F5F5F5] rounded-lg overflow-hidden flex-shrink-0 ${
                      v.is_short ? 'aspect-[9/16] h-[180px]' : 'aspect-video w-[180px]'
                    }`}>
                      {v.thumbnail ? (
                        <img
                          src={`http://localhost:8080${v.thumbnail}`}
                          alt={v.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            (e.target as HTMLImageElement).src = '/placeholder-thumbnail.svg'
                          }}
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#FF6B6B]/20 to-[#FF5252]/20 flex items-center justify-center">
                          <svg className="w-8 h-8 text-[#FF6B6B]/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                          </svg>
                        </div>
                      )}
                      
                      {!v.is_short && (
                        <div className="absolute bottom-1 right-1 bg-black/80 text-white text-xs px-1.5 py-0.5 rounded">
                          {Math.floor(v.duration / 60)}:{String(v.duration % 60).padStart(2, '0')}
                        </div>
                      )}
                    </div>

                    {/* Информация */}
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-medium text-[#1A1A1A] line-clamp-2 group-hover:text-[#FF6B6B] transition-colors">
                        {v.title || 'Без названия'}
                      </h4>
                      <p className="text-xs text-gray-500 mt-1">{v.username || 'Unknown'}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{v.views || 0} просмотров</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}