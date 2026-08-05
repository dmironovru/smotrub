'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface Video {
  user_id: number
  username: string
  title: string
  description: string
  views: number
  likes: number
  tags: string[]
}

interface Props {
  video: Video
}

function formatNumber(num: number): string {
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`
  return num.toString()
}

export default function VideoInfo({ video }: Props) {
  const router = useRouter()
  const [liked, setLiked] = useState(false)
  const [subscribed, setSubscribed] = useState(false)

  const handleProfileClick = () => {
    router.push(`/profile/${video.user_id}`)
  }

  return (
    <div className="mt-4">
      <h1 className="text-xl font-bold text-[#1A1A1A]">{video.title}</h1>
      
      <div className="flex items-center justify-between mt-4 pb-4 border-b border-[#E0E0E0]">
        <div className="flex items-center gap-4">
          <button onClick={handleProfileClick} className="hover:opacity-80 transition-opacity">
            <div className="w-10 h-10 bg-gradient-to-br from-[#FF6B6B] to-[#FF5252] rounded-full flex items-center justify-center text-white font-bold">
              <span>{video.username[0].toUpperCase()}</span>
            </div>
          </button>
          <div>
            <button onClick={handleProfileClick} className="font-semibold text-[#1A1A1A] hover:text-[#FF6B6B] transition-colors text-left">
              {video.username}
            </button>
            <p className="text-gray-500 text-xs">1.2K подписчиков</p>
          </div>
          <button
            onClick={() => setSubscribed(!subscribed)}
            className={`ml-4 px-4 py-2 rounded-full font-semibold transition-all ${
              subscribed
                ? 'bg-[#F5F5F5] text-gray-600 border border-[#E0E0E0]'
                : 'bg-[#FF6B6B] text-white hover:bg-[#FF5252] glow-coral'
            }`}
          >
            {subscribed ? 'Вы подписаны' : 'Подписаться'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center bg-[#F5F5F5] rounded-full overflow-hidden border border-[#E0E0E0]">
            <button
              onClick={() => setLiked(!liked)}
              className={`flex items-center gap-2 px-4 py-2 border-r border-[#E0E0E0] ${
                liked ? 'text-[#FF6B6B]' : 'text-[#1A1A1A] hover:bg-[#E0E0E0]'
              }`}
            >
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M1 21h4V9H1v12zm22-11c0-1.1-.9-2-2-2h-6.31l.95-4.57.03-.32c0-.41-.17-.79-.44-1.06L14.17 1 7.59 7.59C7.22 7.95 7 8.45 7 9v10c0 1.1.9 2 2 2h9c.83 0 1.54-.5 1.84-1.22l3.02-7.05c.09-.23.14-.47.14-.73v-1.91l-.01-.01L23 10z"/>
              </svg>
              {formatNumber(video.likes + (liked ? 1 : 0))}
            </button>
            <button className="px-4 py-2 text-[#1A1A1A] hover:bg-[#E0E0E0]">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M15 3H6c-.83 0-1.54.5-1.84 1.22l-3.02 7.05c-.09.23-.14.47-.14.73v1.91l.01.01L1 14c0 1.1.9 2 2 2h6.31l-.95 4.57-.03.32c0 .41.17.79.44 1.06L9.83 23l6.59-6.59c.36-.36.58-.86.58-1.41V5c0-1.1-.9-2-2-2zm4 0v12h4V3h-4z"/>
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div className="mt-4 p-4 bg-[#F5F5F5] rounded-xl border border-[#E0E0E0]">
        <p className="text-sm text-gray-600">
          <span className="font-semibold text-[#1A1A1A]">{formatNumber(video.views)} просмотров</span>
          {' • '}
          <span>Сегодня</span>
        </p>
        <p className="mt-2 text-sm whitespace-pre-wrap text-[#1A1A1A]">{video.description}</p>
        
        {video.tags.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-4">
            {video.tags.map((tag, i) => (
              <span key={i} className="px-3 py-1 bg-white border border-[#E0E0E0] rounded-full text-xs hover:border-[#FF6B6B] transition-colors cursor-pointer text-gray-600">
                #{tag}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
