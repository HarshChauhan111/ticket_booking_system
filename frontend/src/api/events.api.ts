import type { ApiResponse, EventItem, PaginatedData } from '../types'
import { apiClient } from './client'

export interface EventSearchParams {
  q?: string | undefined
  venue?: string | undefined
  category?: string | undefined
  startDate?: string | undefined
  endDate?: string | undefined
  minPrice?: number | undefined
  maxPrice?: number | undefined
  page?: number
  limit?: number
}

export const eventsApi = {
  async listUpcoming(
    page = 1,
    limit = 9
  ): Promise<PaginatedData<EventItem>> {
    const res = await apiClient.get<ApiResponse<PaginatedData<EventItem>>>(
      '/events',
      { params: { page, limit } }
    )
    return res.data.data
  },

  async searchEvents(
    params: EventSearchParams
  ): Promise<PaginatedData<EventItem>> {
    const cleanParams: Record<string, string | number> = {}
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== '') {
        cleanParams[key] = value
      }
    }

    const res = await apiClient.get<ApiResponse<PaginatedData<EventItem>>>(
      '/events/search',
      { params: cleanParams }
    )
    return res.data.data
  },

  async getEventById(id: string): Promise<EventItem> {
    const res = await apiClient.get<ApiResponse<{ event: EventItem }>>(
      `/events/${id}`
    )
    return res.data.data.event
  },
}

