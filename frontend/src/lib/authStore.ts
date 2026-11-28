'use client'

import { useSyncExternalStore } from 'react'

export interface StoredUser {
  id: number
  username: string
  email?: string
}

const AUTH_EVENT = 'auth-state-changed'

// Snapshots must be referentially stable between changes, so parse the stored
// JSON only when its raw value actually changes.
let cachedRawUser: string | null = null
let cachedUser: StoredUser | null = null

function parseUser(raw: string | null): StoredUser | null {
  if (!raw) return null

  try {
    const parsed: unknown = JSON.parse(raw)
    if (
      typeof parsed === 'object' &&
      parsed !== null &&
      'id' in parsed &&
      typeof parsed.id === 'number' &&
      'username' in parsed &&
      typeof parsed.username === 'string'
    ) {
      return parsed as StoredUser
    }
  } catch {
    // Corrupted storage is treated as a logged-out state.
  }

  return null
}

function subscribe(onStoreChange: () => void): () => void {
  if (typeof window === 'undefined') return () => {}

  window.addEventListener(AUTH_EVENT, onStoreChange)
  window.addEventListener('storage', onStoreChange)

  return () => {
    window.removeEventListener(AUTH_EVENT, onStoreChange)
    window.removeEventListener('storage', onStoreChange)
  }
}

function getTokenSnapshot(): string | null {
  if (typeof window === 'undefined') return null
  return window.localStorage.getItem('token')
}

function getUserSnapshot(): StoredUser | null {
  if (typeof window === 'undefined') return null

  const raw = window.localStorage.getItem('user')
  if (raw !== cachedRawUser) {
    cachedRawUser = raw
    cachedUser = parseUser(raw)
  }

  return cachedUser
}

function getServerSnapshot(): null {
  return null
}

export function useStoredToken(): string | null {
  return useSyncExternalStore(subscribe, getTokenSnapshot, getServerSnapshot)
}

export function useStoredUser(): StoredUser | null {
  return useSyncExternalStore(subscribe, getUserSnapshot, getServerSnapshot)
}
