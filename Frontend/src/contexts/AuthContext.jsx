import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { setAccessToken } from '../services/api/client.js'

const AuthContext = createContext(null)
const STORAGE_KEY = 'fb_session'

function loadStoredSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (parsed?.token && parsed?.user?.role) {
      setAccessToken(parsed.token)
      return parsed
    }
  } catch {
    localStorage.removeItem(STORAGE_KEY)
  }
  return null
}

export function AuthProvider({ children }) {
  const [session, setSession] = useState(loadStoredSession)
  const queryClient = useQueryClient()

  const logout = useCallback(() => {
    setAccessToken(null)
    setSession(null)
    localStorage.removeItem(STORAGE_KEY)
    queryClient.clear()
  }, [queryClient])

  const login = useCallback((response) => {
    const data = response?.data?.data
    if (!data?.accessToken || !data?.user?.role) {
      throw new Error('Phản hồi đăng nhập không đúng định dạng của backend.')
    }
    const nextSession = { token: data.accessToken, user: data.user }
    setAccessToken(data.accessToken)
    setSession(nextSession)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession))
  }, [])

  const updateUser = useCallback((user) => {
    setSession((current) => {
      if (!current) return current
      const next = { ...current, user: { ...current.user, ...user } }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      return next
    })
  }, [])

  useEffect(() => {
    const handleUnauthorized = () => logout()
    window.addEventListener('footballbooking:unauthorized', handleUnauthorized)
    return () => window.removeEventListener('footballbooking:unauthorized', handleUnauthorized)
  }, [logout])

  const value = useMemo(() => ({ session, user: session?.user ?? null, login, logout, updateUser }), [session, login, logout, updateUser])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth phải được dùng bên trong AuthProvider')
  return context
}
