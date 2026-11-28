'use client'

import { Suspense, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'

function LoginPageContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirect = searchParams.get('redirect') || '/'
  
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Ошибка входа')
      }

      // Сохраняем токен и пользователя
      localStorage.setItem('token', data.token)
      localStorage.setItem('user', JSON.stringify({ 
        id: data.id, 
        username: data.username, 
        email: data.email 
      }))

      // Отправляем событие для обновления сайдбара
      window.dispatchEvent(new CustomEvent('auth-state-changed'))

      // Перенаправляем
      router.push(redirect)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка входа')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#1A1A1A]">
      <main className="pt-20 px-4">
        <div className="max-w-md mx-auto">
          <div className="bg-white rounded-2xl shadow-soft border border-[#E0E0E0] p-8">
            <h1 className="text-2xl font-bold mb-6 text-center text-[#1A1A1A]">Вход</h1>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2 text-[#1A1A1A]">
                  Email
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com"
                  required
                  className="w-full px-4 py-3 bg-[#F5F5F5] border border-[#E0E0E0] rounded-xl focus:outline-none focus:border-[#FF6B6B] transition-colors"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2 text-[#1A1A1A]">
                  Пароль
                </label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full px-4 py-3 bg-[#F5F5F5] border border-[#E0E0E0] rounded-xl focus:outline-none focus:border-[#FF6B6B] transition-colors"
                />
              </div>

              {error && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
                  ❌ {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-4 bg-[#FF6B6B] text-white font-semibold rounded-xl hover:bg-[#FF5252] transition-colors disabled:opacity-50 disabled:cursor-not-allowed glow-coral"
              >
                {loading ? 'Вход...' : 'Войти'}
              </button>
            </form>

            <div className="mt-6 text-center">
              <Link href="/register" className="text-sm text-gray-600 hover:text-[#FF6B6B] transition-colors">
                Нет аккаунта? <span className="font-semibold text-[#FF6B6B]">Зарегистрироваться</span>
              </Link>
            </div>

            <div className="mt-4 text-center">
              <Link href="/" className="text-sm text-gray-500 hover:text-[#1A1A1A] transition-colors">
                ← На главную
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#FAFAFA]" />}>
      <LoginPageContent />
    </Suspense>
  )
}
