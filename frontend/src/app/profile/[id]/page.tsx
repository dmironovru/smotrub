'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import VideoCard from '@/components/VideoCard'
import SubscribeButton from '@/components/SubscribeButton'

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
  const [currentUserId, setCurrentUserId] = useState<number | null>(null)
  const [activeTab, setActiveTab] = useState<'videos' | 'shorts'>('videos')

  useEffect(() => {
    const userStr = localStorage.getItem('user')
    if (userStr) {
      try {
        setCurrentUserId(JSON.parse(userStr).id)
      } catch {
        setCurrentUserId(null)
      }
    }

    const fetchProfile = async () => {
      try {
        const [profileRes, videosRes] = await Promise.all([
          fetch(`/api/users/${userId}`),
          fetch(`/api/users/${userId}/videos`),
        ])

        if (!profileRes.ok) {
          throw new Error(`Profile fetch failed: ${profileRes.status}`)
        }

        const profileData = await profileRes.json()
        const videosData = await videosRes.json()

        setProfile(profileData)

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

  const refreshProfile = () => {
    fetch(`/api/users/${userId}`)
      .then(res => (res.ok ? res.json() : null))
      .then(data => {
        if (data) setProfile(data)
      })
      .catch(err => console.error('Error refreshing profile:', err))
  }

  const handleVideoDelete = (videoId: number) => {
    setVideos((prev) => prev.filter((v) => v.id !== videoId))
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
      <div className="flex justify-center items-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FF6B6B]" />
      </div>
    )
  }

  if (!profile) {
    return (
      <div className="flex flex-col items-center justify-center h-screen">
        <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
        </svg>
        <p className="text-gray-500 text-lg">Пользователь не найден</p>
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
    <div className="min-h-screen bg-[#FAFAFA]">
      {/* Шапка профиля */}
      <div className="border-b border-[#E0E0E0] bg-white">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <div className="flex flex-col md:flex-row gap-6 items-start">
            <div className="w-24 h-24 md:w-32 md:h-32 bg-gradient-to-br from-[#FF6B6B] to-[#FF5252] rounded-full flex items-center justify-center text-white text-3xl md:text-4xl font-bold shadow-lg flex-shrink-0">
              {getInitial()}
            </div>

            <div className="flex-1">
              <h1 className="text-2xl font-bold text-[#1A1A1A]">{profile.username || 'Пользователь'}</h1>
              <p className="text-gray-500 text-sm">@{profile.username?.toLowerCase() || 'user'}</p>

              <div className="flex flex-wrap gap-6 mt-3">
                <div>
                  <span className="font-semibold text-[#1A1A1A]">{formatNumber(profile.subscribers || 0)}</span>
                  <span className="text-gray-500 text-sm ml-1">подписчиков</span>
                </div>
                <div>
                  <span className="font-semibold text-[#1A1A1A]">{formatNumber(profile.total_views || 0)}</span>
                  <span className="text-gray-500 text-sm ml-1">просмотров</span>
                </div>
                <div>
                  <span className="font-semibold text-[#1A1A1A]">{profile.total_videos || 0}</span>
                  <span className="text-gray-500 text-sm ml-1">видео</span>
                </div>
              </div>

              <div className="mt-4">
                <SubscribeButton
                  authorId={profile.id}
                  currentUserId={currentUserId}
                  onSubscriptionChange={refreshProfile}
                />
              </div>

              {profile.description && (
                <p className="mt-4 text-sm text-[#1A1A1A]">{profile.description}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Вкладки */}
      <div className="border-b border-[#E0E0E0] bg-white">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex gap-8">
            <button
              onClick={() => setActiveTab('videos')}
              className={`py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'videos'
                  ? 'border-[#FF6B6B] text-[#FF6B6B]'
                  : 'border-transparent text-gray-500 hover:text-[#1A1A1A]'
              }`}
            >
              Видео
            </button>
            <button
              onClick={() => setActiveTab('shorts')}
              className={`py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'shorts'
                  ? 'border-[#FF6B6B] text-[#FF6B6B]'
                  : 'border-transparent text-gray-500 hover:text-[#1A1A1A]'
              }`}
            >
              Shorts
            </button>
          </div>
        </div>
      </div>

      {/* Контент */}
      <div className="max-w-6xl mx-auto px-4 py-6">
        {activeTab === 'videos' && (
          <>
            {regularVideos.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <p className="text-gray-500 text-lg">Нет видео</p>
                <p className="text-gray-400 text-sm">Здесь будут появляться загруженные видео</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {regularVideos.map((video) => (
                  <VideoCard key={video.id} video={video} onDelete={() => handleVideoDelete(video.id)} />
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'shorts' && (
          <>
            {shortsVideos.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                <p className="text-gray-500 text-lg">Нет шортсов</p>
                <p className="text-gray-400 text-sm">Здесь будут появляться загруженные шортсы</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {shortsVideos.map((video) => (
                  <div key={video.id} className="flex justify-center">
                    <VideoCard video={video} onDelete={() => handleVideoDelete(video.id)} />
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
