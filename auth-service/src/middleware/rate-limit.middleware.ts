// ============================================================================
// RATE LIMITING MIDDLEWARE
// ============================================================================

import { ApiResponse, HttpStatus } from "@josephboadi/transport-shared";
import rateLimit from "express-rate-limit";

interface RateLimitOptions {
  max?: number;
  windowMs?: number;
  message?: string;
}

export const rateLimiter = (options: RateLimitOptions = {}) => {
  return rateLimit({
    max: options.max || 100, // Default 100 requests
    windowMs: options.windowMs || 15 * 60 * 1000, // Default 15 minutes
    message: {
      success: false,
      error: {
        code: "RATE_LIMIT_EXCEEDED",
        message: options.message || "Too many requests, please try again later",
      },
    },
    standardHeaders: true,
    legacyHeaders: false,
    handler: (req: any, res: any) => {
      const response: ApiResponse = {
        success: false,
        error: {
          code: "RATE_LIMIT_EXCEEDED",
          message:
            options.message || "Too many requests, please try again later",
        },
      };
      res.status(HttpStatus.SERVICE_UNAVAILABLE).json(response);
    },
  });
};

export default rateLimiter;
