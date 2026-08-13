'use client'

import { useState, useEffect, useRef } from 'react'

interface Comment {
  id: number
  user_id: number
  username: string
  content: string
  created_at: string
}

interface CommentsListProps {
  videoId: number
}

export default function CommentsList({ videoId }: CommentsListProps) {
  const [comments, setComments] = useState<Comment[]>([])
  const [newComment, setNewComment] = useState('')
  const [loading, setLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [currentUserId, setCurrentUserId] = useState<number | null>(null)
  const [openMenuId, setOpenMenuId] = useState<number | null>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const token = localStorage.getItem('token')
    const userStr = localStorage.getItem('user')
    setIsAuthenticated(!!token)
    if (userStr) {
      try {
        const user = JSON.parse(userStr)
        setCurrentUserId(user.id)
      } catch {
        setCurrentUserId(null)
      }
    }
    fetchComments()
  }, [videoId])

  // Закрываем меню при клике вне
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setOpenMenuId(null)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const fetchComments = async () => {
    try {
      const res = await fetch(`http://localhost:8080/api/videos/${videoId}/comments`)
      const data = await res.json()
      setComments(Array.isArray(data) ? data : [])
    } catch (err) {
      console.error('Error fetching comments:', err)
      setComments([])
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newComment.trim()) return

    const token = localStorage.getItem('token')
    if (!token) {
      alert('Требуется авторизация')
      return
    }

    try {
      const res = await fetch('http://localhost:8080/api/comments', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify({
          video_id: videoId,
          content: newComment.trim(),
        }),
      })

      if (res.ok) {
        const data = await res.json()
        const newCommentObj: Comment = {
          id: data.id || Date.now(),
          user_id: data.user_id || currentUserId || 0,
          username: data.username || 'Пользователь',
          content: data.content || newComment.trim(),
          created_at: data.created_at || new Date().toISOString(),
        }
        setComments(prev => [newCommentObj, ...prev])
        setNewComment('')
      } else {
        const err = await res.json()
        alert(err.error || 'Ошибка добавления комментария')
      }
    } catch (err) {
      console.error('Error posting comment:', err)
      alert('Ошибка сети')
    }
  }

  const handleDeleteComment = async (commentId: number) => {
    const token = localStorage.getItem('token')
    if (!token) {
      alert('Требуется авторизация')
      return
    }

    if (!confirm('Удалить этот комментарий?')) return

    try {
      const res = await fetch(`http://localhost:8080/api/comments/${commentId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (res.ok) {
        setComments(prev => prev.filter(c => c.id !== commentId))
        setOpenMenuId(null)
      } else {
        const err = await res.json()
        alert(err.error || 'Ошибка удаления комментария')
      }
    } catch (err) {
      console.error('Error deleting comment:', err)
      alert('Ошибка сети')
    }
  }

  const formatDate = (dateStr: string) => {
    try {
      const date = new Date(dateStr)
      if (isNaN(date.getTime())) return 'Только что'
      return date.toLocaleDateString('ru-RU', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      })
    } catch {
      return 'Только что'
    }
  }

  if (loading) {
    return <div className="text-gray-500 py-4">Загрузка комментариев...</div>
  }

  return (
    <div className="mt-8">
      <h3 className="text-xl font-bold mb-4 text-[#1A1A1A]">
        Комментарии ({comments.length})
      </h3>

      {isAuthenticated ? (
        <form onSubmit={handleSubmit} className="flex gap-3 mb-6">
          <input
            type="text"
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Написать комментарий..."
            className="flex-1 px-4 py-2 bg-[#F5F5F5] border border-[#E0E0E0] rounded-xl focus:outline-none focus:border-[#FF6B6B] transition-all"
          />
          <button
            type="submit"
            disabled={!newComment.trim()}
            className="px-6 py-2 bg-[#FF6B6B] text-white font-semibold rounded-xl hover:bg-[#FF5252] disabled:opacity-50 transition-all"
          >
            Отправить
          </button>
        </form>
      ) : (
        <p className="text-sm text-gray-500 mb-4">
          <a href="/login" className="text-[#FF6B6B] hover:underline">Войдите</a>, чтобы оставить комментарий
        </p>
      )}

      {comments.length === 0 ? (
        <p className="text-gray-500 text-sm">Нет комментариев. Будьте первым!</p>
      ) : (
        <div className="space-y-4">
          {comments.map((comment, index) => {
            const isOwner = currentUserId === comment.user_id
            const uniqueKey = comment.id ? `comment-${comment.id}` : `comment-${index}-${Date.now()}`
            
            return (
              <div 
                key={uniqueKey} 
                className="flex gap-3 p-3 bg-white rounded-xl border border-[#E0E0E0] relative group"
              >
                <div className="w-10 h-10 bg-gradient-to-br from-[#FF6B6B] to-[#FF5252] rounded-full flex-shrink-0 flex items-center justify-center text-white font-bold">
                  {comment.username ? comment.username[0].toUpperCase() : '?'}
                </div>
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-[#1A1A1A]">{comment.username || 'Аноним'}</span>
                    <span className="text-xs text-gray-400">{formatDate(comment.created_at)}</span>
                  </div>
                  <p className="text-[#1A1A1A] mt-1">{comment.content}</p>
                </div>

                {/* Меню-бургер (три точки) — только для своих комментариев */}
                {isOwner && (
                  <div className="relative flex-shrink-0" ref={openMenuId === comment.id ? menuRef : null}>
                    <button
                      onClick={() => setOpenMenuId(openMenuId === comment.id ? null : comment.id)}
                      className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-[#F5F5F5] transition-colors text-gray-500 hover:text-[#1A1A1A]"
                      aria-label="Меню комментария"
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24">
                        <circle cx="12" cy="5" r="2" />
                        <circle cx="12" cy="12" r="2" />
                        <circle cx="12" cy="19" r="2" />
                      </svg>
                    </button>

                    {openMenuId === comment.id && (
                      <div className="absolute right-0 mt-1 w-40 bg-white rounded-xl shadow-lg border border-[#E0E0E0] py-1 z-10">
                        <button
                          onClick={() => handleDeleteComment(comment.id)}
                          className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-[#F5F5F5] transition-colors flex items-center gap-2"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                          Удалить
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}