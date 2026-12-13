import type { ApiResponse, BookingItem } from '../types'
import { apiClient } from './client'

export const bookingsApi = {
  async bookEvent(eventId: string, tickets: number): Promise<BookingItem> {
    const res = await apiClient.post<ApiResponse<{ booking: BookingItem }>>(
      `/events/${eventId}/book`,
      { tickets }
    )
    return res.data.data.booking
  },

  async getMyBookings(): Promise<BookingItem[]> {
    const res = await apiClient.get<ApiResponse<{ bookings: BookingItem[] }>>(
      '/bookings/me'
    )
    return res.data.data.bookings
  },

  async cancelBooking(bookingId: string): Promise<BookingItem> {
    const res = await apiClient.post<ApiResponse<{ booking: BookingItem }>>(
      `/bookings/${bookingId}/cancel`
    )
    return res.data.data.booking
  },
}

