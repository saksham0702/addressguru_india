export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  meta?: ApiMeta;
  error?: ApiErrorPayload;
}

export interface ApiMeta {
  page?: number;
  limit?: number;
  total?: number;
  totalPages?: number;
  requestId?: string;
  timestamp?: string;
}

export interface ApiErrorPayload {
  code: string;
  message: string;
  details?: Array<{
    field?: string | undefined;
    message: string;
    code?: string | undefined;
  }> | undefined;
}

export interface PaginationParams {
  page: number;
  limit: number;
}
