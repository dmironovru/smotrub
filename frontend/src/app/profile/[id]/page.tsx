'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Header from '@/components/Header'
import VideoCard from '@/components/VideoCard'

interface UserProfile {
  id: number
  username: string
  avatar: string
  subscribers: number
  total_views: number
  total_videos: number
  description: string
  joined_date: string
}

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

export default function ProfilePage() {
  const params = useParams()
  const userId = params.id as string

  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [videos, setVideos] = useState<Video[]>([])
  const [loading, setLoading] = useState(true)
  const [subscribed, setSubscribed] = useState(false)

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const [profileRes, videosRes] = await Promise.all([
          fetch(`http://localhost:8080/api/users/${userId}`),
          fetch(`http://localhost:8080/api/users/${userId}/videos`),
        ])

        if (!profileRes.ok) {
          throw new Error(`Profile fetch failed: ${profileRes.status}`)
        }

        const profileData = await profileRes.json()
        const videosData = await videosRes.json()

        setProfile(profileData)

        // Добавляем username из профиля, если в видео его нет
        const videosWithUsername = (Array.isArray(videosData) ? videosData : []).map((v: Video) => ({
          ...v,
          username: v.username || profileData.username || 'Unknown',
        }))

        setVideos(videosWithUsername)
      } catch (err) {
        console.error('Error fetching profile:', err)
        setVideos([])
      } finally {
        setLoading(false)
      }
    }

    fetchProfile()
  }, [userId])

  const handleVideoDelete = (videoId: number) => {
    setVideos((prev) => prev.filter((v) => v.id !== videoId))
    // Обновляем счетчик видео в профиле
    setProfile((prev) => {
      if (!prev) return prev
      return {
        ...prev,
        total_videos: Math.max(0, (prev.total_videos || 0) - 1),
      }
    })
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

  if (!profile) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] text-[#1A1A1A]">
        <Header />
        <div className="flex flex-col items-center justify-center h-screen">
          <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
          </svg>
          <p className="text-gray-500 text-lg">Пользователь не найден</p>
        </div>
      </div>
    )
  }

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
    return num.toString()
  }

  const getInitial = (): string => {
    if (!profile.username) return 'U'
    return profile.username[0].toUpperCase()
  }

  const regularVideos = (videos || []).filter((v) => !v.is_short)
  const shortsVideos = (videos || []).filter((v) => v.is_short)

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#1A1A1A]">
      <Header />
      <main className="pt-16">
        {/* Шапка профиля */}
        <div className="bg-gradient-to-r from-[#FF6B6B]/10 to-[#FF5252]/10 border-b border-[#E0E0E0]">
          <div className="max-w-6xl mx-auto px-4 py-8">
            <div className="flex flex-col md:flex-row gap-6 items-start">
              <div className="w-32 h-32 bg-gradient-to-br from-[#FF6B6B] to-[#FF5252] rounded-full flex items-center justify-center text-white text-4xl font-bold shadow-lg glow-coral">
                {getInitial()}
              </div>

              <div className="flex-1">
                <h1 className="text-3xl font-bold text-[#1A1A1A]">{profile.username || 'Пользователь'}</h1>
                <p className="text-gray-500 text-sm mt-1">@{(profile.username || 'user').toLowerCase()}</p>

                <div className="flex flex-wrap gap-6 mt-4">
                  <div>
                    <p className="text-2xl font-bold text-[#1A1A1A]">{formatNumber(profile.subscribers || 0)}</p>
                    <p className="text-gray-500 text-sm">подписчиков</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-[#1A1A1A]">{formatNumber(profile.total_views || 0)}</p>
                    <p className="text-gray-500 text-sm">просмотров</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-[#1A1A1A]">{profile.total_videos || 0}</p>
                    <p className="text-gray-500 text-sm">видео</p>
                  </div>
                </div>

                <div className="flex gap-3 mt-6">
                  <button
                    onClick={() => setSubscribed(!subscribed)}
                    className={`px-6 py-2.5 rounded-full font-semibold transition-all ${
                      subscribed
                        ? 'bg-[#F5F5F5] text-[#1A1A1A] border border-[#E0E0E0]'
                        : 'bg-[#FF6B6B] text-white hover:bg-[#FF5252] glow-coral'
                    }`}
                  >
                    {subscribed ? '✓ Вы подписаны' : 'Подписаться'}
                  </button>
                </div>
              </div>
            </div>

            {profile.description && (
              <div className="mt-8 p-4 bg-white rounded-xl border border-[#E0E0E0]">
                <p className="text-[#1A1A1A]">{profile.description}</p>
              </div>
            )}
          </div>
        </div>

        {/* Видео канала */}
        <div className="max-w-6xl mx-auto px-4 py-8">
          {/* Обычные видео */}
          {regularVideos.length > 0 && (
            <div className="mb-12">
              <h2 className="text-xl font-bold mb-6 text-[#1A1A1A] flex items-center gap-2">
                <svg className="w-6 h-6 text-[#FF6B6B]" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
                Видео
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {regularVideos.map((video) => (
                  <VideoCard key={video.id} video={video} onDelete={() => handleVideoDelete(video.id)} />
                ))}
              </div>
            </div>
          )}

          {/* Shorts */}
          {shortsVideos.length > 0 && (
            <div>
              <h2 className="text-xl font-bold mb-6 text-[#1A1A1A] flex items-center gap-2">
                <svg className="w-6 h-6 text-[#FF6B6B]" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z" />
                </svg>
                Shorts
              </h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {shortsVideos.map((video) => (
                  <div key={video.id} className="flex justify-center">
                    <VideoCard video={video} onDelete={() => handleVideoDelete(video.id)} />
                  </div>
                ))}
              </div>
            </div>
          )}

          {videos.length === 0 && (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              <p className="text-gray-500 text-lg">Нет видео</p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}