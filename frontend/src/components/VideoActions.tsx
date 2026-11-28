'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

interface Props {
  videoId: number
  videoUserId: number
  onDelete?: () => void
}

export default function VideoActions({ videoId, videoUserId, onDelete }: Props) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [showEdit, setShowEdit] = useState(false)
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')

  const currentUser = typeof window !== 'undefined' ? localStorage.getItem('user') : null
  const currentUserId = currentUser ? JSON.parse(currentUser).id : null

  if (currentUserId !== videoUserId) {
    return null
  }

  const handleDelete = async () => {
    if (!confirm('Удалить видео? Это действие нельзя отменить.')) return

    const token = localStorage.getItem('token')
    if (!token) return

    setLoading(true)

    try {
      const res = await fetch(`/api/videos/${videoId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Ошибка удаления')
      }

      console.log('✅ Video deleted successfully')

      onDelete?.()

      // Очищаем весь кэш и делаем жёсткий редирект
      if (typeof window !== 'undefined') {
        // Очищаем localStorage от кэша
        sessionStorage.clear()
        
        // Ждём немного и делаем полную перезагрузку
        setTimeout(() => {
          window.location.replace('/')
        }, 100)
        
        return
      }
      
      // Фолбэк
      router.push('/')
      
    } catch (err) {
      console.error('❌ Delete error:', err)
      alert(err instanceof Error ? err.message : 'Ошибка удаления')
      setLoading(false)
    }
  }

  const handleEdit = async () => {
    const token = localStorage.getItem('token')
    if (!token) return

    if (!title.trim()) {
      alert('Название обязательно')
      return
    }

    setLoading(true)

    try {
      const res = await fetch(`/api/videos/${videoId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ title, description }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Ошибка')
      }

      setShowEdit(false)
      alert('Видео обновлено!')
      window.location.reload()
    } catch (err) {
      console.error(err)
      alert(err instanceof Error ? err.message : 'Ошибка')
      setLoading(false)
    }
  }

  if (showEdit) {
    return (
      <div className="p-4 bg-[#F5F5F5] rounded-xl border border-[#E0E0E0] mt-4">
        <h3 className="font-bold mb-3">Редактировать видео</h3>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Название"
          className="w-full px-4 py-2 bg-white border border-[#E0E0E0] rounded-lg mb-3"
        />
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Описание"
          rows={3}
          className="w-full px-4 py-2 bg-white border border-[#E0E0E0] rounded-lg mb-3"
        />
        <div className="flex gap-2">
          <button
            onClick={handleEdit}
            disabled={loading}
            className="px-4 py-2 bg-[#FF6B6B] text-white rounded-lg hover:bg-[#FF5252] disabled:opacity-50"
          >
            {loading ? '...' : 'Сохранить'}
          </button>
          <button
            onClick={() => setShowEdit(false)}
            className="px-4 py-2 bg-[#E0E0E0] text-gray-600 rounded-lg hover:bg-[#D0D0D0]"
          >
            Отмена
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex gap-2 mt-4">
      <button
        onClick={() => {
          setTitle('')
          setDescription('')
          setShowEdit(true)
        }}
        className="px-4 py-2 bg-[#F5F5F5] border border-[#E0E0E0] rounded-full text-sm hover:bg-[#E0E0E0] transition-colors"
      >
        ✏️ Редактировать
      </button>
      <button
        onClick={handleDelete}
        disabled={loading}
        className="px-4 py-2 bg-red-50 border border-red-200 rounded-full text-sm text-red-600 hover:bg-red-100 transition-colors disabled:opacity-50"
      >
        {loading ? '🗑️ Удаление...' : '🗑️ Удалить'}
      </button>
    </div>
  )
}
