import { createContext } from 'react'
import type { LoginPayload, RegisterPayload } from '../api/auth.api'
import type { User } from '../types'

export interface AuthContextValue {
  user: User | null
  isLoading: boolean
  login: (payload: LoginPayload) => Promise<User>
  register: (payload: RegisterPayload) => Promise<User>
  logout: () => void
}

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined
)

