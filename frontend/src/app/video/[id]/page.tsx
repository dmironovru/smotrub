'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Header from '@/components/Header'
import VideoPlayer from '@/components/VideoPlayer'
import VideoInfo from '@/components/VideoInfo'
import RelatedVideos from '@/components/RelatedVideos'
import CommentsList from '@/components/CommentsList'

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

export default function VideoPage() {
  const params = useParams()
  const videoId = params.id as string
  
  const [video, setVideo] = useState<Video | null>(null)
  const [related, setRelated] = useState<Video[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      fetch(`http://localhost:8080/api/videos/${videoId}`).then(res => res.json()),
      fetch('http://localhost:8080/api/recommendations').then(res => res.json())
    ])
    .then(([videoData, relatedData]) => {
      setVideo(videoData)
      setRelated(relatedData.slice(0, 5))
      setLoading(false)
    })
    .catch(err => {
      console.error(err)
      setLoading(false)
    })
  }, [videoId])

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

  if (!video) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] text-[#1A1A1A]">
        <Header />
        <div className="flex flex-col items-center justify-center h-screen">
          <p className="text-gray-500 text-lg">Видео не найдено</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#1A1A1A]">
      <Header />
      <main className="pt-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Левая колонка - видео и инфо */}
            <div className="lg:col-span-2">
              <VideoPlayer video={video} />
              <VideoInfo video={video} />
              <CommentsList videoId={video.id} />
            </div>

            {/* Правая колонка - рекомендации */}
            <div className="lg:col-span-1">
              <h2 className="text-lg font-bold mb-4 text-[#1A1A1A]">Рекомендуемые</h2>
              <div className="space-y-4">
                {related.map(v => (
                  <RelatedVideos key={v.id} video={v} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
