import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import {
  AUTHENTICATION_LOST_EVENT,
} from '../services/api'
import {
  login as loginRequest,
  logout as logoutRequest,
  restoreSession,
} from '../services/auth.service'
import type {
  AuthUser,
} from '../types/auth'
import {
  AuthContext,
  type AuthContextValue,
} from './auth-context'

interface AuthProviderProps {
  children: ReactNode
}

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const [user, setUser] =
    useState<AuthUser | null>(null)

  const [
    isInitializing,
    setIsInitializing,
  ] = useState(true)

  useEffect(() => {
    let isMounted = true

    const handleAuthenticationLost =
      () => {
        if (isMounted) {
          setUser(null)
          setIsInitializing(false)
        }
      }

    window.addEventListener(
      AUTHENTICATION_LOST_EVENT,
      handleAuthenticationLost,
    )

    void restoreSession()
      .then((restoredUser) => {
        if (isMounted) {
          setUser(restoredUser)
        }
      })
      .catch(() => {
        if (isMounted) {
          setUser(null)
        }
      })
      .finally(() => {
        if (isMounted) {
          setIsInitializing(false)
        }
      })

    return () => {
      isMounted = false

      window.removeEventListener(
        AUTHENTICATION_LOST_EVENT,
        handleAuthenticationLost,
      )
    }
  }, [])

  const login = useCallback(
    async (
      email: string,
      password: string,
    ): Promise<AuthUser> => {
      const authenticatedUser =
        await loginRequest(
          email,
          password,
        )

      setUser(authenticatedUser)

      return authenticatedUser
    },
    [],
  )

  const logout = useCallback(
    async (): Promise<void> => {
      try {
        await logoutRequest()
      } finally {
        setUser(null)
      }
    },
    [],
  )

  const hasPermission = useCallback(
    (permission: string): boolean =>
      user?.permissions.includes(
        permission,
      ) ?? false,
    [user],
  )

  const value =
    useMemo<AuthContextValue>(
      () => ({
        user,
        isInitializing,
        isAuthenticated:
          user !== null,
        login,
        logout,
        hasPermission,
      }),
      [
        user,
        isInitializing,
        login,
        logout,
        hasPermission,
      ],
    )

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}