import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { auth } from '../api'
import { onUnauthorized, tokenStorage } from '../api/client'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(() => !tokenStorage.get())

  useEffect(() => {
    if (!tokenStorage.get()) return
    auth
      .me()
      .then((response) => setUser(response.data))
      .catch(() => tokenStorage.clear())
      .finally(() => setReady(true))
  }, [])

  useEffect(() => onUnauthorized(() => setUser(null)), [])

  const signIn = useCallback(({ token, user }) => {
    tokenStorage.set(token)
    setUser(user)
  }, [])

  const login = useCallback(async (credentials) => signIn((await auth.login(credentials)).data), [signIn])
  const register = useCallback(async (fields) => signIn((await auth.register(fields)).data), [signIn])

  const logout = useCallback(async () => {
    try {
      await auth.logout()
    } catch {
      // The token is dropped locally either way.
    }
    tokenStorage.clear()
    setUser(null)
  }, [])

  const value = useMemo(
    () => ({ user, ready, isAdmin: user?.role === 'admin', login, register, logout }),
    [user, ready, login, register, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// oxlint-disable-next-line react/only-export-components
export function useAuth() {
  return useContext(AuthContext)
}
