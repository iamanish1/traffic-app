export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data?: T;
}

export const createSuccessResponse = <T>(data: T, message?: string): ApiResponse<T> => ({
  success: true,
  data,
  ...(message ? { message } : {}),
});

export const createErrorResponse = (message: string, details?: unknown): ApiResponse<null> => ({
  success: false,
  message,
  ...(details ? { details } : {}),
});


