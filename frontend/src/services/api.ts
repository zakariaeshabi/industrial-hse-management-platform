import axios, {
  type InternalAxiosRequestConfig,
} from 'axios'

import type {
  ApiResponse,
  RefreshResponseData,
} from '../types/auth'

interface RetryableRequestConfig
  extends InternalAxiosRequestConfig {
  _retry?: boolean
}

export const AUTHENTICATION_LOST_EVENT =
  'hse:authentication-lost'

export const apiBaseUrl = (
  import.meta.env.VITE_API_URL ??
  'http://localhost:5000/api/v1'
).replace(/\/+$/, '')

let accessToken: string | null = null

let refreshPromise:
  | Promise<string>
  | null = null

export function setAccessToken(
  token: string | null,
): void {
  accessToken = token
}

export function getAccessToken():
  | string
  | null {
  return accessToken
}

export const api = axios.create({
  baseURL: apiBaseUrl,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use(
  (
    config: InternalAxiosRequestConfig,
  ) => {
    if (
      accessToken &&
      !config.headers.Authorization
    ) {
      config.headers.Authorization =
        `Bearer ${accessToken}`
    }

    return config
  },
)

api.interceptors.response.use(
  (response) => response,

  async (error: unknown) => {
    if (!axios.isAxiosError(error)) {
      return Promise.reject(error)
    }

    const originalRequest =
      error.config as
        | RetryableRequestConfig
        | undefined

    const status = error.response?.status
    const requestUrl =
      originalRequest?.url ?? ''

    const cannotRefresh =
      requestUrl.includes('/auth/login') ||
      requestUrl.includes('/auth/refresh') ||
      requestUrl.includes('/auth/logout')

    if (
      status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      cannotRefresh
    ) {
      return Promise.reject(error)
    }

    originalRequest._retry = true

    try {
      if (!refreshPromise) {
        refreshPromise = axios
          .post<
            ApiResponse<RefreshResponseData>
          >(
            `${apiBaseUrl}/auth/refresh`,
            undefined,
            {
              withCredentials: true,
            },
          )
          .then((response) => {
            const newAccessToken =
              response.data.data.accessToken

            setAccessToken(newAccessToken)

            return newAccessToken
          })
          .finally(() => {
            refreshPromise = null
          })
      }

      const newAccessToken =
        await refreshPromise

      originalRequest.headers.Authorization =
        `Bearer ${newAccessToken}`

      return api(originalRequest)
    } catch (refreshError) {
      setAccessToken(null)

      window.dispatchEvent(
        new Event(
          AUTHENTICATION_LOST_EVENT,
        ),
      )

      return Promise.reject(refreshError)
    }
  },
)