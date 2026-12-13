import type { ApiResponse, User } from '../types'
import { apiClient } from './client'

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
}

export interface AuthResponseData {
  user: User
  token: string
}

export const authApi = {
  async login(payload: LoginPayload): Promise<AuthResponseData> {
    const res = await apiClient.post<ApiResponse<AuthResponseData>>(
      '/auth/login',
      payload
    )
    return res.data.data
  },

  async register(payload: RegisterPayload): Promise<AuthResponseData> {
    const res = await apiClient.post<ApiResponse<AuthResponseData>>(
      '/auth/register',
      payload
    )
    return res.data.data
  },

  async getMe(): Promise<User> {
    const res = await apiClient.get<ApiResponse<{ user: User }>>('/auth/me')
    return res.data.data.user
  },
}

