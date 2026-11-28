'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function RegisterPage() {
  const router = useRouter()
  
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError('Пароли не совпадают')
      return
    }

    if (password.length < 6) {
      setError('Пароль должен быть не менее 6 символов')
      return
    }

    setLoading(true)

    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, email, password }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Ошибка регистрации')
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

      // Перенаправляем на главную
      router.push('/')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка регистрации')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#1A1A1A]">
      <main className="pt-20 px-4">
        <div className="max-w-md mx-auto">
          <div className="bg-white rounded-2xl shadow-soft border border-[#E0E0E0] p-8">
            <h1 className="text-2xl font-bold mb-6 text-center text-[#1A1A1A]">Регистрация</h1>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-semibold mb-2 text-[#1A1A1A]">
                  Имя пользователя
                </label>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="username"
                  required
                  minLength={3}
                  className="w-full px-4 py-3 bg-[#F5F5F5] border border-[#E0E0E0] rounded-xl focus:outline-none focus:border-[#FF6B6B] transition-colors"
                />
              </div>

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
                  minLength={6}
                  className="w-full px-4 py-3 bg-[#F5F5F5] border border-[#E0E0E0] rounded-xl focus:outline-none focus:border-[#FF6B6B] transition-colors"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2 text-[#1A1A1A]">
                  Подтвердите пароль
                </label>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  minLength={6}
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
                {loading ? 'Регистрация...' : 'Зарегистрироваться'}
              </button>
            </form>

            <div className="mt-6 text-center">
              <Link href="/login" className="text-sm text-gray-600 hover:text-[#FF6B6B] transition-colors">
                Уже есть аккаунт? <span className="font-semibold text-[#FF6B6B]">Войти</span>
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