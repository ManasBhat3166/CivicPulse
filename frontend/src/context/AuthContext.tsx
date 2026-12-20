import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { authApi, setApiToken, setUnauthorizedHandler } from '../services/api'
import type { User } from '../types'

interface AuthState {
  user: User | null; loading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}
const AuthContext = createContext<AuthState | undefined>(undefined)

function clearDrafts() {
  for (const key of Object.keys(localStorage)) {
    if (key.startsWith('civicpulse.draft.')) localStorage.removeItem(key)
  }
}
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(() => Boolean(sessionStorage.getItem('civicpulse.token')))
  const queryClient = useQueryClient()

  const expireSession = useCallback(() => {
    setApiToken(null)
    sessionStorage.removeItem('civicpulse.token')
    setUser(null)
    queryClient.clear()
  }, [queryClient])

  const logout = useCallback(() => {
    clearDrafts()
    expireSession()
  }, [expireSession])

  useEffect(() => {
    setUnauthorizedHandler(expireSession)
    const controller = new AbortController()
    let active = true
    if (sessionStorage.getItem('civicpulse.token')) authApi.me(controller.signal).then(result => {
      if (active) setUser(result)
    }).catch(() => {
      if (active) expireSession()
    }).finally(() => {
      if (active) setLoading(false)
    })
    return () => { active = false; controller.abort(); setUnauthorizedHandler(null) }
  }, [expireSession])

  async function login(email: string, password: string) {
    const session = await authApi.login(email, password)
    queryClient.clear()
    setApiToken(session.access_token)
    sessionStorage.setItem('civicpulse.token', session.access_token)
    setUser(session.user)
  }

  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('AuthProvider missing')
  return auth
}
