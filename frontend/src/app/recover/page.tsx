'use client'

import { useState } from 'react'
import Link from 'next/link'

export default function RecoverPage() {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState('')
  const [email, setEmail] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    try {
      const res = await fetch('http://localhost:8080/api/auth/recover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.error || 'Ошибка')
      }

      setResult(`Ваш пароль: ${data.password}`)
    } catch (err: any) {
      setResult(err.message)
    } finally {
      setLoading(false)
    }
  }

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
          <h1 className="text-2xl font-bold text-[#1A1A1A] mb-2">Восстановление пароля</h1>
          <p className="text-gray-500 text-sm mb-6">Введите email для получения пароля</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-semibold mb-2 text-[#1A1A1A]">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                className="w-full px-4 py-3 bg-[#F5F5F5] border border-[#E0E0E0] rounded-xl focus:outline-none focus:border-[#FF6B6B] transition-colors"
              />
            </div>

            {result && (
              <div className={`p-3 rounded-xl text-sm ${
                result.includes('Пароль') ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
              }`}>
                {result}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-[#FF6B6B] text-white font-semibold rounded-xl hover:bg-[#FF5252] transition-colors disabled:opacity-50 disabled:cursor-not-allowed glow-coral"
            >
              {loading ? 'Отправка...' : 'Получить пароль'}
            </button>
          </form>

          <div className="text-center mt-6">
            <Link href="/login" className="text-[#FF6B6B] font-semibold text-sm hover:underline">
              ← Назад ко входу
            </Link>
          </div>

          {/* Подсказка */}
          <div className="mt-8 p-4 bg-yellow-50 border border-yellow-200 rounded-xl">
            <p className="text-xs text-yellow-700">
              🔐 <strong>Для разработки:</strong> используйте тестовые аккаунты на странице входа
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
