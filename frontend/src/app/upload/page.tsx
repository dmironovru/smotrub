'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Header from '@/components/Header'

export default function UploadPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    tags: '',
    isShort: false,
  })
  const [file, setFile] = useState<File | null>(null)
  const [thumbnail, setThumbnail] = useState<File | null>(null)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0])
    }
  }

  const handleThumbnailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setThumbnail(e.target.files[0])
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (!file) {
      setError('Выберите видео файл')
      return
    }
    if (!formData.title) {
      setError('Введите название видео')
      return
    }

    setLoading(true)

    const uploadData = new FormData()
    uploadData.append('video', file)
    uploadData.append('title', formData.title)
    uploadData.append('description', formData.description)
    uploadData.append('tags', formData.tags)
    uploadData.append('is_short', formData.isShort.toString())
    if (thumbnail) {
      uploadData.append('thumbnail', thumbnail)
    }

    try {
      const res = await fetch('http://localhost:8080/api/upload', {
        method: 'POST',
        body: uploadData,
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Ошибка загрузки')
      }

      setSuccess(true)
      setTimeout(() => {
        router.push(formData.isShort ? '/shorts' : `/video/${data.id}`)
      }, 1500)
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#1A1A1A]">
      <Header />
      <main className="pt-20 px-4 max-w-2xl mx-auto">
        <h1 className="text-2xl font-bold mb-6 text-[#1A1A1A]">Загрузка видео</h1>

        {success ? (
          <div className="p-6 bg-green-50 border border-green-200 rounded-xl text-center">
            <svg className="w-16 h-16 text-green-500 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            <p className="text-green-700 font-semibold">Видео успешно загружено!</p>
            <p className="text-green-600 text-sm mt-2">Перенаправление...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Тип контента */}
            <div>
              <label className="block text-sm font-semibold mb-2 text-[#1A1A1A]">
                Тип контента
              </label>
              <div className="flex gap-4">
                <label className={`flex-1 p-4 border-2 rounded-xl cursor-pointer transition-all ${
                  !formData.isShort 
                    ? 'border-[#FF6B6B] bg-[#FF6B6B]/5' 
                    : 'border-[#E0E0E0] hover:border-[#FF6B6B]/50'
                }`}>
                  <input
                    type="radio"
                    name="contentType"
                    checked={!formData.isShort}
                    onChange={() => setFormData({ ...formData, isShort: false })}
                    className="hidden"
                  />
                  <div className="text-center">
                    <svg className="w-8 h-8 mx-auto mb-2 text-[#FF6B6B]" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M8 5v14l11-7z"/>
                    </svg>
                    <p className="font-semibold">Видео</p>
                    <p className="text-xs text-gray-500">Обычный формат 16:9</p>
                  </div>
                </label>
                <label className={`flex-1 p-4 border-2 rounded-xl cursor-pointer transition-all ${
                  formData.isShort 
                    ? 'border-[#FF6B6B] bg-[#FF6B6B]/5' 
                    : 'border-[#E0E0E0] hover:border-[#FF6B6B]/50'
                }`}>
                  <input
                    type="radio"
                    name="contentType"
                    checked={formData.isShort}
                    onChange={() => setFormData({ ...formData, isShort: true })}
                    className="hidden"
                  />
                  <div className="text-center">
                    <svg className="w-8 h-8 mx-auto mb-2 text-[#FF6B6B]" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9l6 4.5-6 4.5z"/>
                    </svg>
                    <p className="font-semibold">Shorts</p>
                    <p className="text-xs text-gray-500">Вертикальный формат 9:16</p>
                  </div>
                </label>
              </div>
            </div>

            {/* Видео файл — кастомный стиль */}
            <div>
              <label className="block text-sm font-semibold mb-2 text-[#1A1A1A]">
                Видео файл
              </label>
              <div className="border-2 border-dashed border-[#E0E0E0] rounded-xl p-6 text-center hover:border-[#FF6B6B] transition-colors bg-white">
                <input
                  type="file"
                  accept="video/mp4,video/webm,video/*"
                  onChange={handleFileChange}
                  className="hidden"
                  id="video-upload"
                />
                <label htmlFor="video-upload" className="cursor-pointer">
                  <svg className="w-12 h-12 text-gray-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                  </svg>
                  {file ? (
                    <p className="text-green-600 font-medium">✓ {file.name}</p>
                  ) : (
                    <p className="text-gray-600 font-medium">Нажмите для выбора файла</p>
                  )}
                  <p className="text-gray-400 text-xs mt-2">MP4, WebM, до 500MB</p>
                </label>
              </div>
            </div>

            {/* Обложка — кастомный стиль */}
            <div>
              <label className="block text-sm font-semibold mb-2 text-[#1A1A1A]">
                Обложка (thumbnail)
              </label>
              <div className="border-2 border-dashed border-[#E0E0E0] rounded-xl p-6 text-center hover:border-[#FF6B6B] transition-colors bg-white">
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleThumbnailChange}
                  className="hidden"
                  id="thumbnail-upload"
                />
                <label htmlFor="thumbnail-upload" className="cursor-pointer">
                  <svg className="w-12 h-12 text-gray-400 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  {thumbnail ? (
                    <p className="text-green-600 font-medium">✓ {thumbnail.name}</p>
                  ) : (
                    <p className="text-gray-600 font-medium">Нажмите для выбора обложки</p>
                  )}
                  <p className="text-gray-400 text-xs mt-2">JPG, PNG (авто-обложка из видео если не указать)</p>
                </label>
              </div>
            </div>

            {/* Название */}
            <div>
              <label className="block text-sm font-semibold mb-2 text-[#1A1A1A]">
                Название *
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Введите название видео"
                className="w-full px-4 py-3 bg-white border border-[#E0E0E0] rounded-xl focus:outline-none focus:border-[#FF6B6B] transition-colors"
              />
            </div>

            {/* Описание */}
            <div>
              <label className="block text-sm font-semibold mb-2 text-[#1A1A1A]">
                Описание
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Расскажите о видео..."
                rows={4}
                className="w-full px-4 py-3 bg-white border border-[#E0E0E0] rounded-xl focus:outline-none focus:border-[#FF6B6B] transition-colors resize-none"
              />
            </div>

            {/* Теги */}
            <div>
              <label className="block text-sm font-semibold mb-2 text-[#1A1A1A]">
                Теги
              </label>
              <input
                type="text"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                placeholder="рыбалка, природа, отдых (через запятую)"
                className="w-full px-4 py-3 bg-white border border-[#E0E0E0] rounded-xl focus:outline-none focus:border-[#FF6B6B] transition-colors"
              />
            </div>

            {error && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || !file}
              className="w-full py-3 bg-[#FF6B6B] text-white font-semibold rounded-xl hover:bg-[#FF5252] transition-colors disabled:opacity-50 disabled:cursor-not-allowed glow-coral"
            >
              {loading ? 'Загрузка...' : 'Опубликовать'}
            </button>
          </form>
        )}
      </main>
    </div>
  )
}
