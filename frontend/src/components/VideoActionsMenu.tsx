'use client'

import { useState, useRef, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface VideoActionsMenuProps {
  videoId: number
  isOwner: boolean
  onDelete?: () => void
}

export default function VideoActionsMenu({ videoId, isOwner, onDelete }: VideoActionsMenuProps) {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleDelete = async () => {
    if (!confirm('Удалить это видео?')) return

    const token = localStorage.getItem('token')
    if (!token) {
      alert('Требуется авторизация')
      return
    }

    try {
      const res = await fetch(`http://localhost:8080/api/videos/${videoId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      })

      if (res.ok) {
        if (onDelete) onDelete()
        router.push('/')
      } else {
        const err = await res.json()
        alert(err.error || 'Ошибка удаления видео')
      }
    } catch (err) {
      console.error('Error deleting video:', err)
      alert('Ошибка сети')
    }
  }

  const handleEdit = () => {
    router.push(`/video/${videoId}/edit`)
  }

  if (!isOwner) return null

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 rounded-full hover:bg-[#F5F5F5] transition-colors text-gray-500 hover:text-[#1A1A1A]"
        aria-label="Меню действий"
      >
        <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
          <circle cx="12" cy="5" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="12" cy="19" r="2" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-1 w-48 bg-white rounded-xl shadow-lg border border-[#E0E0E0] py-1 z-20">
          <button
            onClick={handleEdit}
            className="w-full text-left px-4 py-2 text-sm text-[#1A1A1A] hover:bg-[#F5F5F5] transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            ✏️ Редактировать
          </button>
          <button
            onClick={handleDelete}
            className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-[#F5F5F5] transition-colors flex items-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
            🗑️ Удалить
          </button>
        </div>
      )}
    </div>
  )
}