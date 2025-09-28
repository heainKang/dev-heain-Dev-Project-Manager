export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
}

export class ResponseHelper {
  static success<T>(data: T, message?: string): ApiResponse<T> {
    return {
      success: true,
      data,
      message
    };
  }

  static error(error: string, message?: string): ApiResponse {
    return {
      success: false,
      error,
      message
    };
  }

  static created<T>(data: T, message?: string): ApiResponse<T> {
    return {
      success: true,
      data,
      message: message || 'Resource created successfully'
    };
  }

  static updated<T>(data: T, message?: string): ApiResponse<T> {
    return {
      success: true,
      data,
      message: message || 'Resource updated successfully'
    };
  }

  static deleted(message?: string): ApiResponse {
    return {
      success: true,
      message: message || 'Resource deleted successfully'
    };
  }

  static notFound(resource: string = 'Resource'): ApiResponse {
    return {
      success: false,
      error: `${resource} not found`
    };
  }

  static serverError(error?: Error | string | unknown): ApiResponse {
    let errorMessage = 'Internal server error';
    
    if (error instanceof Error) {
      errorMessage = error.message;
    } else if (typeof error === 'string') {
      errorMessage = error;
    } else if (error && typeof error === 'object' && 'message' in error) {
      errorMessage = String(error.message);
    }
    
    return {
      success: false,
      error: errorMessage
    };
  }
}