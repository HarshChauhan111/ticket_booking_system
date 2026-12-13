export interface ApiResponseBody<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PaginatedData<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function successResponse<T>(
  message: string,
  data: T
): ApiResponseBody<T> {
  return { success: true, message, data };
}

export function paginatedResponse<T>(
  message: string,
  items: T[],
  total: number,
  page: number,
  limit: number
): ApiResponseBody<PaginatedData<T>> {
  return {
    success: true,
    message,
    data: {
      items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}
