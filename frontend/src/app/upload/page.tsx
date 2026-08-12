'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/Header'

export default function UploadPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    tags: '',
    is_short: false,
  })
  const [videoFile, setVideoFile] = useState<File | null>(null)
  const [isAuthorized, setIsAuthorized] = useState(false)

  // Проверяем авторизацию при загрузке страницы
  useEffect(() => {
    const token = localStorage.getItem('token')
    if (!token) {
      // Если нет токена — редирект на логин
      router.push('/login?redirect=/upload')
      return
    }
    setIsAuthorized(true)
  }, [router])

  // Если не авторизован — показываем загрузку
  if (!isAuthorized) {
    return (
      <div className="min-h-screen bg-[#FAFAFA] text-[#1A1A1A]">
        <Header />
        <div className="flex flex-col items-center justify-center h-screen">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#FF6B6B] mb-4"></div>
          <p className="text-gray-500">Проверка авторизации...</p>
        </div>
      </div>
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setLoading(true)

    if (!videoFile) {
      setError('Выберите видео файл')
      setLoading(false)
      return
    }

    const uploadData = new FormData()
    uploadData.append('video', videoFile)
    uploadData.append('title', formData.title)
    uploadData.append('description', formData.description)
    uploadData.append('tags', formData.tags)
    uploadData.append('is_short', formData.is_short.toString())

    const token = localStorage.getItem('token')

    try {
      console.log('📤 Starting upload...', videoFile.name)
      
      const response = await fetch('http://localhost:8080/api/upload', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        body: uploadData,
      })

      console.log('📥 Response status:', response.status)

      const data = await response.json()
      console.log('📥 Response data:', data)

      if (!response.ok) {
        // Если токен протух — редирект на логин
        if (response.status === 401) {
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          router.push('/login?redirect=/upload')
          return
        }
        throw new Error(data.error || 'Ошибка загрузки')
      }

      setSuccess('✅ Видео успешно загружено!')
      
      setFormData({ title: '', description: '', tags: '', is_short: false })
      setVideoFile(null)
      
      setTimeout(() => {
        router.push('/')
      }, 2000)
      
    } catch (err: any) {
      console.error('❌ Upload error:', err)
      setError(err.message || 'Не удалось загрузить видео')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#1A1A1A]">
      <Header />
      <main className="pt-20 px-4">
        <div className="max-w-2xl mx-auto">
          <h1 className="text-2xl font-bold mb-6 text-[#1A1A1A]">Загрузка видео</h1>

          <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-soft border border-[#E0E0E0] p-8">
            {/* Выбор файла */}
            <div className="mb-6">
              <label className="block text-sm font-semibold mb-2 text-[#1A1A1A]">
                Видео файл *
              </label>
              <div className="border-2 border-dashed border-[#E0E0E0] rounded-xl p-8 text-center hover:border-[#FF6B6B] transition-colors">
                <input
                  type="file"
                  accept="video/*"
                  onChange={(e) => setVideoFile(e.target.files?.[0] || null)}
                  className="hidden"
                  id="video-upload"
                  required
                />
                <label htmlFor="video-upload" className="cursor-pointer">
                  <svg className="w-12 h-12 mx-auto text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  {videoFile ? (
                    <p className="text-[#FF6B6B] font-semibold">{videoFile.name}</p>
                  ) : (
                    <>
                      <p className="text-gray-600 mb-2">Перетащите видео сюда или кликните</p>
                      <p className="text-xs text-gray-400">MP4, WebM, до 500MB</p>
                    </>
                  )}
                </label>
              </div>
            </div>

            {/* Название */}
            <div className="mb-4">
              <label className="block text-sm font-semibold mb-2 text-[#1A1A1A]">
                Название *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Введите название видео"
                required
                className="w-full px-4 py-3 bg-[#F5F5F5] border border-[#E0E0E0] rounded-xl focus:outline-none focus:border-[#FF6B6B] transition-colors"
              />
            </div>

            {/* Описание */}
            <div className="mb-4">
              <label className="block text-sm font-semibold mb-2 text-[#1A1A1A]">
                Описание
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Опишите ваше видео"
                rows={4}
                className="w-full px-4 py-3 bg-[#F5F5F5] border border-[#E0E0E0] rounded-xl focus:outline-none focus:border-[#FF6B6B] transition-colors resize-none"
              />
            </div>

            {/* Теги */}
            <div className="mb-4">
              <label className="block text-sm font-semibold mb-2 text-[#1A1A1A]">
                Теги (через запятую)
              </label>
              <input
                type="text"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                placeholder="рыбалка, образование, природа"
                className="w-full px-4 py-3 bg-[#F5F5F5] border border-[#E0E0E0] rounded-xl focus:outline-none focus:border-[#FF6B6B] transition-colors"
              />
            </div>

            {/* Shorts чекбокс */}
            <div className="mb-6">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.is_short}
                  onChange={(e) => setFormData({ ...formData, is_short: e.target.checked })}
                  className="w-5 h-5 rounded border-[#E0E0E0] text-[#FF6B6B] focus:ring-[#FF6B6B]"
                />
                <span className="text-sm font-semibold text-[#1A1A1A]">Это Short (вертикальное видео до 60 сек)</span>
              </label>
            </div>

            {/* Сообщения */}
            {error && (
              <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-xl text-red-600">
                ❌ {error}
              </div>
            )}

            {success && (
              <div className="mb-4 p-4 bg-green-50 border border-green-200 rounded-xl text-green-600">
                {success}
              </div>
            )}

            {/* Кнопка */}
            <button
              type="submit"
              disabled={loading || !videoFile}
              className="w-full py-4 bg-[#FF6B6B] text-white font-semibold rounded-xl hover:bg-[#FF5252] transition-colors disabled:opacity-50 disabled:cursor-not-allowed glow-coral"
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Загрузка...
                </span>
              ) : (
                '📤 Загрузить видео'
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  )
}
