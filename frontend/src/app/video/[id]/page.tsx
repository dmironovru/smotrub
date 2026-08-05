'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Header from '@/components/Header'
import VideoPlayer from '@/components/VideoPlayer'
import VideoInfo from '@/components/VideoInfo'
import RelatedVideos from '@/components/RelatedVideos'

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
  const [video, setVideo] = useState<Video | null>(null)
  const [loading, setLoading] = useState(true)
  const [relatedVideos, setRelatedVideos] = useState<Video[]>([])

  useEffect(() => {
    const videoId = params.id
    fetch(`http://localhost:8080/api/videos/${videoId}`)
      .then(res => res.json())
      .then(data => {
        setVideo(data)
        setLoading(false)
      })
      .catch(err => {
        console.error(err)
        setLoading(false)
      })

    fetch('http://localhost:8080/api/videos')
      .then(res => res.json())
      .then(data => {
        setRelatedVideos(data.slice(0, 10))
      })
  }, [params.id])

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
        <div className="flex justify-center items-center h-screen">
          <h1 className="text-2xl text-[#1A1A1A]">Видео не найдено</h1>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#1A1A1A]">
      <Header />
      <main className="pt-16 px-4 max-w-[1800px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 py-6">
          <div className="lg:col-span-2">
            <VideoPlayer video={video} />
            <VideoInfo video={video} />
          </div>
          <div className="lg:col-span-1">
            <h2 className="text-xl font-bold mb-4 text-[#1A1A1A]">Рекомендуемые</h2>
            <div className="space-y-4">
              {relatedVideos
                .filter(v => v.id !== video.id)
                .map(v => (
                  <RelatedVideos key={v.id} video={v} />
                ))}
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
