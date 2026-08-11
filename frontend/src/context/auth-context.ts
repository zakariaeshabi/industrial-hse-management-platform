import { createContext } from 'react'

import type {
  AuthUser,
} from '../types/auth'

export interface AuthContextValue {
  user: AuthUser | null
  isInitializing: boolean
  isAuthenticated: boolean

  login: (
    email: string,
    password: string,
  ) => Promise<AuthUser>

  logout: () => Promise<void>

  hasPermission: (
    permission: string,
  ) => boolean
}

export const AuthContext =
  createContext<
    AuthContextValue | undefined
  >(undefined)