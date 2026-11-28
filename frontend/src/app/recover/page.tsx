'use client'

import Link from 'next/link'

export default function RecoverPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-2">
            <div className="w-14 h-10 bg-[#FF6B6B] rounded-xl flex items-center justify-center glow-coral">
              <svg className="w-6 h-6 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M8 5v14l11-7z" />
              </svg>
            </div>
            <span className="text-2xl font-bold text-[#1A1A1A]">Smotrub</span>
          </Link>
        </div>

        <div className="bg-white rounded-2xl shadow-soft border border-[#E0E0E0] p-8">
          <h1 className="text-2xl font-bold text-[#1A1A1A] mb-4">Восстановление пароля</h1>
          <p className="text-gray-600 text-sm leading-relaxed">
            Автоматический сброс пароля в демо-версии отключён: сервер не отправляет письма и не
            выдает пароли по email. Это сделано намеренно — такой механизм был бы уязвим.
          </p>

          <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-xl">
            <p className="text-xs text-yellow-800 leading-relaxed">
              🔐 <strong>Для демо:</strong> используйте тестовые аккаунты{' '}
              <code className="font-mono">test@test.com / password123</code> или{' '}
              <code className="font-mono">demo@smotrub.ru / demo123</code>, либо зарегистрируйте
              новый аккаунт.
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-2 text-sm">
            <Link href="/login" className="text-[#FF6B6B] font-semibold hover:underline">
              ← К входу
            </Link>
            <Link href="/register" className="text-[#FF6B6B] font-semibold hover:underline">
              Создать аккаунт →
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
