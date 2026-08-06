'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function LoginPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [formData, setFormData] = useState({
    email: '',
    password: '',
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch('http://localhost:8080/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Ошибка входа')
      }

      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify({ id: data.id, username: data.username }))

      router.push('/')
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Тестовые пользователи для разработки
  const testUsers = [
    { email: 'test@test.com', password: 'password123', name: 'Тестовый пользователь' },
    { email: 'demo@smotrub.ru', password: 'demo123', name: 'Демо аккаунт' },
  ]

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="w-14 h-10 bg-[#FF6B6B] rounded-xl flex items-center justify-center glow-coral">
              <svg className="w-6 h-6 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z"/>
              </svg>
            </div>
            <span className="text-2xl font-bold text-[#1A1A1A]">Smotrub</span>
          </Link>
        </div>

        <div className="bg-white rounded-2xl shadow-soft border border-[#E0E0E0] p-8">
          <h1 className="text-2xl font-bold text-[#1A1A1A] mb-2">Вход</h1>
          <p className="text-gray-500 text-sm mb-6">Введите данные для входа</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-2 text-[#1A1A1A]">Email</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="you@example.com"
                required
                className="w-full px-4 py-3 bg-[#F5F5F5] border border-[#E0E0E0] rounded-xl focus:outline-none focus:border-[#FF6B6B] transition-colors"
              />
            </div>

            <div>
              <label className="block text-sm font-semibold mb-2 text-[#1A1A1A]">Пароль</label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="••••••••"
                required
                className="w-full px-4 py-3 bg-[#F5F5F5] border border-[#E0E0E0] rounded-xl focus:outline-none focus:border-[#FF6B6B] transition-colors"
              />
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#FF6B6B] text-white font-semibold rounded-xl hover:bg-[#FF5252] transition-colors disabled:opacity-50 disabled:cursor-not-allowed glow-coral"
            >
              {loading ? 'Вход...' : 'Войти'}
            </button>
          </form>

          {/* Ссылка на восстановление */}
          <div className="text-center mt-6">
            <Link href="/recover" className="text-[#FF6B6B] font-semibold text-sm hover:underline">
              Забыли пароль?
            </Link>
          </div>

          {/* Тестовые аккаунты для разработки */}
          <div className="mt-8 p-4 bg-[#F5F5F5] rounded-xl border border-[#E0E0E0]">
            <p className="text-xs font-semibold text-gray-600 mb-3">📋 Тестовые аккаунты:</p>
            {testUsers.map((user, i) => (
              <div key={i} className="text-xs text-gray-500 mb-2 last:mb-0">
                <span className="font-medium">{user.name}:</span><br/>
                Email: <code className="bg-white px-1 rounded">{user.email}</code><br/>
                Пароль: <code className="bg-white px-1 rounded">{user.password}</code>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
