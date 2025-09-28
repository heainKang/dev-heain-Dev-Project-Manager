"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResponseHelper = void 0;
class ResponseHelper {
    static success(data, message) {
        return {
            success: true,
            data,
            message
        };
    }
    static error(error, message) {
        return {
            success: false,
            error,
            message
        };
    }
    static created(data, message) {
        return {
            success: true,
            data,
            message: message || 'Resource created successfully'
        };
    }
    static updated(data, message) {
        return {
            success: true,
            data,
            message: message || 'Resource updated successfully'
        };
    }
    static deleted(message) {
        return {
            success: true,
            message: message || 'Resource deleted successfully'
        };
    }
    static notFound(resource = 'Resource') {
        return {
            success: false,
            error: `${resource} not found`
        };
    }
    static serverError(error) {
        let errorMessage = 'Internal server error';
        if (error instanceof Error) {
            errorMessage = error.message;
        }
        else if (typeof error === 'string') {
            errorMessage = error;
        }
        else if (error && typeof error === 'object' && 'message' in error) {
            errorMessage = String(error.message);
        }
        return {
            success: false,
            error: errorMessage
        };
    }
}
exports.ResponseHelper = ResponseHelper;
