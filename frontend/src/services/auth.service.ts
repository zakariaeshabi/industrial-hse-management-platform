import axios from 'axios'

import {
  api,
  setAccessToken,
} from './api'
import type {
  ApiResponse,
  AuthUser,
  CurrentUserResponseData,
  LoginResponseData,
  RefreshResponseData,
} from '../types/auth'

interface ApiErrorData {
  message?: string
  code?: string
}

let restoreSessionPromise:
  | Promise<AuthUser>
  | null = null

export async function login(
  email: string,
  password: string,
): Promise<AuthUser> {
  const response = await api.post<
    ApiResponse<LoginResponseData>
  >(
    '/auth/login',
    {
      email: email
        .trim()
        .toLowerCase(),
      password,
    },
  )

  const {
    accessToken,
    user,
  } = response.data.data

  setAccessToken(accessToken)

  return user
}

export async function refreshSession():
  Promise<string> {
  const response = await api.post<
    ApiResponse<RefreshResponseData>
  >('/auth/refresh')

  const accessToken =
    response.data.data.accessToken

  setAccessToken(accessToken)

  return accessToken
}

export async function getCurrentUser():
  Promise<AuthUser> {
  const response = await api.get<
    ApiResponse<CurrentUserResponseData>
  >('/auth/me')

  return response.data.data.user
}

export function restoreSession():
  Promise<AuthUser> {
  if (!restoreSessionPromise) {
    restoreSessionPromise = (
      async () => {
        try {
          await refreshSession()

          return await getCurrentUser()
        } catch (error) {
          setAccessToken(null)
          throw error
        }
      }
    )().finally(() => {
      restoreSessionPromise = null
    })
  }

  return restoreSessionPromise
}

export async function logout():
  Promise<void> {
  try {
    await api.post('/auth/logout')
  } finally {
    setAccessToken(null)
  }
}

export function getApiErrorMessage(
  error: unknown,
  fallbackMessage =
    'Une erreur inattendue est survenue.',
): string {
  if (
    axios.isAxiosError<ApiErrorData>(
      error,
    )
  ) {
    return (
      error.response?.data.message ??
      fallbackMessage
    )
  }

  if (error instanceof Error) {
    return error.message
  }

  return fallbackMessage
}