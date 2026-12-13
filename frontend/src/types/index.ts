export type UserRole = 'user' | 'admin'

export interface User {
  _id: string
  name: string
  email: string
  role: UserRole
  createdAt: string
  updatedAt: string
}

export interface EventItem {
  _id: string
  eventCode: string
  name: string
  description: string
  venue: string
  category: string
  dateTime: string
  ticketPrice: number
  totalSeats: number
  availableSeats: number
  createdAt: string
  updatedAt: string
}

export type BookingStatus = 'confirmed' | 'cancelled'

export interface BookingEventSummary {
  _id: string
  eventCode: string
  name: string
  venue: string
  category: string
  dateTime: string
  ticketPrice: number
}

export interface BookingItem {
  _id: string
  user: string
  event: BookingEventSummary | string
  tickets: number
  totalPrice: number
  bookedAt: string
  status: BookingStatus
  createdAt: string
  updatedAt: string
}

export interface ApiResponse<T> {
  success: boolean
  message: string
  data: T
}

export interface PaginatedData<T> {
  items: T[]
  total: number
  page: number
  limit: number
  totalPages: number
}

