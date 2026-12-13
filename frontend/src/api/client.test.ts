import { beforeEach, describe, expect, it } from 'vitest'
import { apiClient, getApiErrorMessage } from './client'
import { clearStoredToken, getStoredToken, setStoredToken } from '../utils/authStorage'

describe('apiClient and authStorage', () => {
  beforeEach(() => {
    clearStoredToken()
  })

  it('stores and clears JWT token in localStorage', () => {
    expect(getStoredToken()).toBeNull()
    setStoredToken('jwt-123')
    expect(getStoredToken()).toBe('jwt-123')
    clearStoredToken()
    expect(getStoredToken()).toBeNull()
  })

  it('attaches Authorization Bearer header when a token is stored', async () => {
    setStoredToken('test-token-abc')

    const handlers = (
      apiClient.interceptors.request as unknown as {
        handlers: Array<{ fulfilled: (config: Record<string, unknown>) => Record<string, unknown> }>
      }
    ).handlers

    const config = { headers: {} as Record<string, string> }
    const result = handlers[0]?.fulfilled(config) as { headers: Record<string, string> }
    expect(result.headers.Authorization).toBe('Bearer test-token-abc')
  })

  it('omits Authorization header when no token is stored', () => {
    const handlers = (
      apiClient.interceptors.request as unknown as {
        handlers: Array<{ fulfilled: (config: Record<string, unknown>) => Record<string, unknown> }>
      }
    ).handlers

    const config = { headers: {} as Record<string, string> }
    const result = handlers[0]?.fulfilled(config) as { headers: Record<string, string> }
    expect(result.headers.Authorization).toBeUndefined()
  })

  it('extracts backend error message and validation details cleanly', () => {
    const axiosLikeError = {
      isAxiosError: true,
      response: {
        data: {
          message: 'Validation failed',
          errors: [{ field: 'email', message: 'Invalid email' }],
        },
      },
      message: 'Request failed with status code 422',
    }

    expect(getApiErrorMessage(axiosLikeError)).toBe('Validation failed: Invalid email')
    expect(getApiErrorMessage(new Error('Network down'))).toBe('Network down')
    expect(getApiErrorMessage('unknown')).toBe('An unexpected error occurred')
  })
})

