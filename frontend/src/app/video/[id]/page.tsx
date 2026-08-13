'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Header from '@/components/Header'
import VideoPlayer from '@/components/VideoPlayer'
import VideoInfo from '@/components/VideoInfo'
import CommentsList from '@/components/CommentsList'
import RelatedVideos from '@/components/RelatedVideos'
import VideoActionsMenu from '@/components/VideoActionsMenu'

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
  created_at?: string
}

export default function VideoPage() {
  const params = useParams()
  const router = useRouter()
  const videoId = params.id as string

  const [video, setVideo] = useState<Video | null>(null)
  const [loading, setLoading] = useState(true)
  const [currentUserId, setCurrentUserId] = useState<number | null>(null)

  useEffect(() => {
    const token = localStorage.getItem('token')
    const userStr = localStorage.getItem('user')
    if (token && userStr) {
      try {
        const user = JSON.parse(userStr)
        setCurrentUserId(user.id)
      } catch {
        setCurrentUserId(null)
      }
    }

    fetch(`http://localhost:8080/api/videos/${videoId}`)
      .then(res => res.json())
      .then(data => {
        setVideo(data)
        setLoading(false)
      })
      .catch(err => {
        console.error('Error fetching video:', err)
        setLoading(false)
      })
  }, [videoId])

  const handleDeleteVideo = () => {
    router.push('/')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] text-[#1A1A1A]">
        <Header />
        <div className="flex justify-center items-center h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FF6B6B]" />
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
          <button
            onClick={() => router.push('/')}
            className="mt-4 px-6 py-2 bg-[#FF6B6B] text-white rounded-xl hover:bg-[#FF5252]"
          >
            На главную
          </button>
        </div>
      </div>
    )
  }

  const isOwner = currentUserId === video.user_id

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#1A1A1A]">
      <Header />
      <main className="pt-20 px-4 max-w-7xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <div className="bg-black rounded-xl overflow-hidden aspect-video">
              <VideoPlayer video={video} />
            </div>

            <div className="mt-4">
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1">
                  <VideoInfo video={video} />
                </div>
                {isOwner && (
                  <div className="flex-shrink-0 mt-2">
                    <VideoActionsMenu
                      videoId={video.id}
                      isOwner={isOwner}
                      onDelete={handleDeleteVideo}
                    />
                  </div>
                )}
              </div>
            </div>

            <div className="mt-8">
              <CommentsList videoId={parseInt(videoId)} />
            </div>
          </div>

          <div className="lg:col-span-1">
            <RelatedVideos videoId={parseInt(videoId)} tags={video.tags || []} />
          </div>
        </div>
      </main>
    </div>
  )
}