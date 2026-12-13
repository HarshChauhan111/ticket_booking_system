import axios, { type InternalAxiosRequestConfig } from 'axios'
import { getStoredToken } from '../utils/authStorage'

interface ApiValidationDetail {
  field?: string
  message: string
}

interface ApiErrorPayload {
  message?: string
  errors?: ApiValidationDetail[]
}

const API_BASE_URL =
  import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api'

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
})

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getStoredToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

/**
 * Extracts a clear, user-friendly error message from Axios / API error payloads.
 */
export function getApiErrorMessage(error: unknown): string {
  if (axios.isAxiosError<ApiErrorPayload>(error)) {
    const payload = error.response?.data
    if (payload?.message) {
      const firstDetail = payload.errors?.[0]?.message
      return firstDetail ? `${payload.message}: ${firstDetail}` : payload.message
    }
    return error.message || 'Request failed'
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'An unexpected error occurred'
}

