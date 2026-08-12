'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface Props {
  videoId: number
  initialLikes: number
  initialDislikes: number
}

export default function ShortsActions({ videoId, initialLikes, initialDislikes }: Props) {
  const router = useRouter()
  const [likes, setLikes] = useState(initialLikes)
  const [userLike, setUserLike] = useState(0)
  const [loading, setLoading] = useState(false)
  const [token, setToken] = useState<string | null>(null)

  useEffect(() => {
    const t = localStorage.getItem('token')
    setToken(t)
    
    if (t) {
      fetch(`http://localhost:8080/api/videos/${videoId}/likes`, {
        headers: { 'Authorization': `Bearer ${t}` }
      })
        .then(res => res.json())
        .then(data => {
          setLikes(data.likes)
          setUserLike(data.user_like)
        })
        .catch(err => console.error(err))
    }
  }, [videoId])

  const handleLike = async () => {
    if (!token) {
      alert('Войдите чтобы лайкать!')
      router.push('/login')
      return
    }

    setLoading(true)
    const newType = userLike === 1 ? 0 : 1
    
    try {
      const res = await fetch('http://localhost:8080/api/like', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          video_id: videoId,
          like_type: newType
        }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error)

      setLikes(data.likes)
      setUserLike(data.user_like)
    } catch (err: any) {
      console.error(err)
      alert(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleComments = () => {
    router.push(`/video/${videoId}`)
  }

  return (
    <div className="flex gap-6 pointer-events-auto">
      <button 
        onClick={handleLike}
        disabled={loading}
        className="flex flex-col items-center gap-1 text-white"
      >
        <svg className={`w-8 h-8 ${userLike === 1 ? 'fill-current text-[#FF6B6B]' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
        </svg>
        <span className="text-sm">{likes || 0}</span>
      </button>
      
      <button 
        onClick={handleComments}
        className="flex flex-col items-center gap-1 text-white"
      >
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
        </svg>
        <span className="text-sm">Коммент</span>
      </button>
      
      <button className="flex flex-col items-center gap-1 text-white">
        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
        </svg>
        <span className="text-sm">Поделиться</span>
      </button>
    </div>
  )
}