'use client'

import Link from 'next/link'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function Header() {
  const router = useRouter()
  const [searchQuery, setSearchQuery] = useState('')
  const [user, setUser] = useState<{ id: number; username: string } | null>(null)

  const loadUser = () => {
    const userData = localStorage.getItem('user')
    if (userData) {
      try {
        setUser(JSON.parse(userData))
      } catch {
        setUser(null)
      }
    } else {
      setUser(null)
    }
  }

  useEffect(() => {
    loadUser()

    // Слушаем событие изменения авторизации (вход/выход)
    const handleAuthChange = () => {
      console.log('📋 Header: auth-state-changed event received!')
      loadUser()
    }
    window.addEventListener('auth-state-changed', handleAuthChange)
    return () => {
      window.removeEventListener('auth-state-changed', handleAuthChange)
    }
  }, [])

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    if (searchQuery.trim()) {
      router.push(`/search?q=${encodeURIComponent(searchQuery)}`)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
    window.dispatchEvent(new CustomEvent('auth-state-changed'))
    router.push('/')
    window.location.reload()
  }

  return (
    <header className="fixed top-0 left-0 right-0 h-16 bg-[#FAFAFA] border-b border-[#E0E0E0] z-40">
      <div className="flex items-center justify-between h-full px-4">
        {/* Левая часть: логотип */}
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center gap-2">
            <div className="w-10 h-10 bg-[#FF6B6B] rounded-xl flex items-center justify-center glow-coral">
              <svg className="w-6 h-6 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
            <span className="text-xl font-bold text-[#1A1A1A] hidden sm:block">Smotrub</span>
          </Link>
        </div>

        {/* Поиск */}
        <form onSubmit={handleSearch} className="flex-1 max-w-xl mx-4">
          <div className="flex">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Введите запрос..."
              className="flex-1 px-4 py-2 bg-[#F5F5F5] border border-[#E0E0E0] rounded-l-xl focus:outline-none focus:border-[#FF6B6B] transition-all text-[#1A1A1A] placeholder-gray-400"
            />
            <button
              type="submit"
              className="px-6 py-2 bg-[#F5F5F5] border border-l-0 border-[#E0E0E0] rounded-r-xl hover:bg-[#FF6B6B] hover:text-white transition-colors group"
            >
              <svg className="w-5 h-5 text-gray-500 group-hover:text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </div>
        </form>

        {/* Правая часть */}
        <div className="flex items-center gap-4">
          <Link
            href="/upload"
            className="px-4 py-2 rounded-xl bg-[#FF6B6B] hover:bg-[#FF5252] text-white transition-all font-medium glow-coral"
          >
            Загрузить
          </Link>

          {user ? (
            <div className="flex items-center gap-3">
              <Link
                href={`/profile/${user.id}`}
                className="w-10 h-10 bg-gradient-to-br from-[#FF6B6B] to-[#FF5252] rounded-full flex items-center justify-center text-white font-bold border-2 border-[#FAFAFA] shadow-sm hover:opacity-80 transition-opacity"
              >
                {user.username[0].toUpperCase()}
              </Link>
              <button
                onClick={handleLogout}
                className="px-4 py-2 rounded-xl bg-[#F5F5F5] hover:bg-[#E0E0E0] border border-[#E0E0E0] transition-all font-medium text-[#1A1A1A]"
              >
                Выход
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="px-4 py-2 rounded-xl bg-[#FF6B6B] hover:bg-[#FF5252] text-white transition-all font-medium glow-coral"
            >
              Войти
            </Link>
          )}
        </div>
      </div>
    </header>
  )
}
