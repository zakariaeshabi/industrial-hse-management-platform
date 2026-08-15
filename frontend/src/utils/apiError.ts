import axios from 'axios'

interface ApiErrorData {
  message?: string
  code?: string
  errors?: Record<string, string[]>
}

export function getApiErrorMessage(
  error: unknown,
  fallbackMessage =
    'Une erreur inattendue est survenue.',
): string {
  if (axios.isAxiosError<ApiErrorData>(error)) {
    const fieldErrors =
      error.response?.data.errors

    const firstFieldError = fieldErrors
      ? Object.values(fieldErrors).flat()[0]
      : undefined

    return (
      firstFieldError ??
      error.response?.data.message ??
      fallbackMessage
    )
  }

  if (error instanceof Error) {
    return error.message
  }

  return fallbackMessage
}  