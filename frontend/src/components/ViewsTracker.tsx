'use client'

import { useEffect, useRef } from 'react'

interface Props {
  videoId: number
  onViewsUpdate?: (views: number) => void
}

export default function ViewsTracker({ videoId, onViewsUpdate }: Props) {
  const tracked = useRef(false)

  useEffect(() => {
    // Отслеживаем только один раз за сессию
    if (tracked.current) return
    
    tracked.current = true

    // Увеличиваем счётчик через 30 секунд (если пользователь досмотрел)
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`http://localhost:8080/api/videos/${videoId}/view`, {
          method: 'POST',
        })
        
        if (res.ok) {
          const data = await res.json()
          if (onViewsUpdate) {
            onViewsUpdate(data.views)
          }
        }
      } catch (err) {
        console.error('Error tracking view:', err)
      }
    }, 30000) // 30 секунд

    return () => clearTimeout(timer)
  }, [videoId, onViewsUpdate])

  return null
}
