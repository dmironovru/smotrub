'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface Comment {
  id: number
  user_id: number
  username: string
  content: string
  created_at: string
}

interface Props {
  videoId: number
}

export default function CommentsList({ videoId }: Props) {
  const router = useRouter()
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState('')
  const [loading, setLoading] = useState(false)
  const [user, setUser] = useState<{ id: number; username: string } | null>(null)

  useEffect(() => {
    const userData = localStorage.getItem('user')
    if (userData) {
      setUser(JSON.parse(userData))
    }
    
    fetchComments()
  }, [videoId])

  const fetchComments = async () => {
    try {
      const res = await fetch(`http://localhost:8080/api/videos/${videoId}/comments`)
      const data = await res.json()
      // Защита от null
      setComments(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error(err)
      setComments([])
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    const token = localStorage.getItem('token')
    if (!token) {
      alert('🔐 Войдите чтобы комментировать!')
      router.push('/login')
      return
    }

    if (!newComment.trim()) {
      alert('Введите текст комментария')
      return
    }

    setLoading(true)

    try {
      const res = await fetch('http://localhost:8080/api/comments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          video_id: videoId,
          content: newComment
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Ошибка')
      }

      setComments([{
        id: data.id,
        user_id: data.user_id,
        username: data.username,
        content: data.content,
        created_at: new Date().toISOString()
      }, ...comments])
      
      setNewComment('')
    } catch (err: any) {
      console.error(err)
      alert(err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (commentId: number) => {
    const token = localStorage.getItem('token')
    if (!token) return

    if (!confirm('Удалить комментарий?')) return

    try {
      const res = await fetch(`http://localhost:8080/api/comments/${commentId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        },
      })

      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Ошибка')
      }

      setComments(comments.filter(c => c.id !== commentId))
    } catch (err: any) {
      console.error(err)
      alert(err.message)
    }
  }

  const formatDate = (dateString: string): string => {
    const date = new Date(dateString)
    const now = new Date()
    const diff = now.getTime() - date.getTime()
    const hours = Math.floor(diff / (1000 * 60 * 60))
    
    if (hours < 1) return 'Только что'
    if (hours < 24) return `${hours} ч назад`
    if (hours < 48) return 'Вчера'
    return date.toLocaleDateString('ru-RU')
  }

  return (
    <div className="mt-8">
      <h2 className="text-lg font-bold mb-4 text-[#1A1A1A]">
        Комментарии ({comments.length})
      </h2>

      <form onSubmit={handleSubmit} className="mb-6">
        <div className="flex gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-[#FF6B6B] to-[#FF5252] rounded-full flex-shrink-0 flex items-center justify-center text-white font-bold">
            {user ? user.username[0].toUpperCase() : '?'}
          </div>
          <div className="flex-1">
            <textarea
              value={newComment}
              onChange={(e) => setNewComment(e.target.value)}
              placeholder="Добавить комментарий..."
              rows={3}
              className="w-full px-4 py-3 bg-[#F5F5F5] border border-[#E0E0E0] rounded-xl focus:outline-none focus:border-[#FF6B6B] transition-colors resize-none"
            />
            <div className="flex justify-end mt-2">
              <button
                type="submit"
                disabled={loading || !newComment.trim()}
                className="px-6 py-2 bg-[#FF6B6B] text-white font-semibold rounded-full hover:bg-[#FF5252] transition-colors disabled:opacity-50 disabled:cursor-not-allowed glow-coral"
              >
                {loading ? 'Отправка...' : 'Комментировать'}
              </button>
            </div>
          </div>
        </div>
      </form>

      <div className="space-y-4">
        {comments.length === 0 ? (
          <p className="text-gray-500 text-center py-8">Нет комментариев. Будьте первым!</p>
        ) : (
          comments.map(comment => (
            <div key={comment.id} className="flex gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-[#FF6B6B] to-[#FF5252] rounded-full flex-shrink-0 flex items-center justify-center text-white font-bold">
                {comment.username[0].toUpperCase()}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-[#1A1A1A]">{comment.username}</span>
                  <span className="text-xs text-gray-500">{formatDate(comment.created_at)}</span>
                </div>
                <p className="text-sm text-[#1A1A1A] mt-1">{comment.content}</p>
                
                {user && user.id === comment.user_id && (
                  <button
                    onClick={() => handleDelete(comment.id)}
                    className="text-xs text-gray-400 hover:text-red-500 transition-colors mt-2"
                  >
                    Удалить
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
