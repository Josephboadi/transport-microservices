// ============================================================================
// SESSION MIDDLEWARE
// ============================================================================

import { ApiResponse, HttpStatus } from "@josephboadi/transport-shared";
import { NextFunction, Request, Response } from "express";
import { SessionService } from "../services/session.service";

// Extend Request interface to include session data
declare global {
  namespace Express {
    interface Request {
      sessionData?: any;
      sessionId?: string;
    }
  }
}

export const sessionMiddleware = async (
  req: any,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // Skip session middleware for auth endpoints (login, register, etc.)
    if (
      req.path.startsWith("/api/v1/login") ||
      req.path.startsWith("/api/v1/register")
    ) {
      return next();
    }

    // Get session ID from cookie or header
    const sessionId =
      req.cookies?.sessionId || (req.headers["x-session-id"] as string);
    // const sessionId = req.session.sessionId;

    if (!sessionId) {
      const response: ApiResponse = {
        success: false,
        error: {
          code: "SESSION_REQUIRED",
          message: "Session required for this request",
        },
      };
      res.status(HttpStatus.UNAUTHORIZED).json(response);
      return;
    }

    // Validate and refresh session if needed
    const { session, tokensRefreshed } =
      await SessionService.validateAndRefreshSession(sessionId);

    if (!session) {
      const response: ApiResponse = {
        success: false,
        error: {
          code: "SESSION_INVALID",
          message: "Invalid or expired session",
        },
      };
      res.status(HttpStatus.UNAUTHORIZED).json(response);
      return;
    }

    // Attach session data to request
    req.sessionData = session;
    req.sessionId = sessionId;

    // If tokens were refreshed, set new tokens in response headers
    if (tokensRefreshed) {
      res.setHeader("X-New-Access-Token", session.tokens.accessToken);
      res.setHeader("X-New-Refresh-Token", session.tokens.refreshToken);
    }

    next();
  } catch (error: any) {
    console.error("Session middleware error:", error);
    const response: ApiResponse = {
      success: false,
      error: {
        code: "SESSION_ERROR",
        message: "Session validation failed",
      },
    };
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response);
  }
};

export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  // console.log("req.sessionData==========================", req);
  try {
    if (!req.sessionData) {
      const response: ApiResponse = {
        success: false,
        error: {
          code: "AUTHENTICATION_REQUIRED",
          message: "Authentication required for this request",
        },
      };
      res.status(HttpStatus.UNAUTHORIZED).json(response);
      return;
    }

    next();
  } catch (error: any) {
    console.error("Auth middleware error:", error);
    const response: ApiResponse = {
      success: false,
      error: {
        code: "AUTHENTICATION_ERROR",
        message: "Authentication validation failed",
      },
    };
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response);
  }
};

export const requireRole = (requiredRoles: string[]) => {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.sessionData) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "AUTHENTICATION_REQUIRED",
            message: "Authentication required for this request",
          },
        };
        res.status(HttpStatus.UNAUTHORIZED).json(response);
        return;
      }

      const userRoles = req.sessionData.roles.map((role: any) => role.name);
      const hasRequiredRole = requiredRoles.some((role) =>
        userRoles.includes(role)
      );

      if (!hasRequiredRole) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "INSUFFICIENT_PERMISSIONS",
            message: "Insufficient permissions to access this resource",
          },
        };
        res.status(HttpStatus.FORBIDDEN).json(response);
        return;
      }

      next();
    } catch (error: any) {
      console.error("Role middleware error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "PERMISSION_ERROR",
          message: "Permission validation failed",
        },
      };
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response);
    }
  };
};

export const requirePermission = (requiredPermissions: string[]) => {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.sessionData) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "AUTHENTICATION_REQUIRED",
            message: "Authentication required for this request",
          },
        };
        res.status(HttpStatus.UNAUTHORIZED).json(response);
        return;
      }

      const userPermissions = req.sessionData.permissions.map(
        (permission: any) => permission.name
      );
      const hasRequiredPermission = requiredPermissions.some((permission) =>
        userPermissions.includes(permission)
      );

      if (!hasRequiredPermission) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "INSUFFICIENT_PERMISSIONS",
            message: "Insufficient permissions to access this resource",
          },
        };
        res.status(HttpStatus.FORBIDDEN).json(response);
        return;
      }

      next();
    } catch (error: any) {
      console.error("Permission middleware error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "PERMISSION_ERROR",
          message: "Permission validation failed",
        },
      };
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response);
    }
  };
};

export default sessionMiddleware;
