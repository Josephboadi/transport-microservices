// ============================================================================
// PERMISSION VERIFICATION MIDDLEWARE
// ============================================================================

import { ApiResponse, HttpStatus } from "@josephboadi/transport-shared";
import { NextFunction, Request, Response } from "express";

// Permission mapping for different endpoints and HTTP methods
const PERMISSION_MAP: Record<string, Record<string, string>> = {
  // User Management
  "/api/v1/users": {
    GET: "users.read",
    POST: "users.create",
  },
  "/api/v1/users/:id": {
    GET: "users.read",
    PUT: "users.update",
    DELETE: "users.delete",
  },

  // Role Management
  "/api/v1/roles": {
    GET: "roles.read",
    POST: "roles.create",
  },
  "/api/v1/roles/:id": {
    GET: "roles.read",
    PUT: "roles.update",
    DELETE: "roles.delete",
  },
  "/api/v1/roles/:id/hierarchy": {
    GET: "roles.read",
  },

  // Permission Management
  "/api/v1/permissions": {
    GET: "permissions.read",
    POST: "permissions.create",
  },
  "/api/v1/permissions/:id": {
    GET: "permissions.read",
  },
  "/api/v1/permissions/check": {
    POST: "permissions.check",
  },
  "/api/v1/permissions/check-context": {
    POST: "permissions.check",
  },
  "/api/v1/permissions/stats": {
    GET: "permissions.read",
  },

  // Driver Management
  "/api/v1/drivers": {
    GET: "drivers.read",
    POST: "drivers.create",
  },
  "/api/v1/drivers/:id": {
    GET: "drivers.read",
    PUT: "drivers.update",
    DELETE: "drivers.delete",
  },
  "/api/v1/vehicles": {
    GET: "drivers.read",
    POST: "drivers.create",
  },
  "/api/v1/vehicles/:id": {
    GET: "drivers.read",
    PUT: "drivers.update",
    DELETE: "drivers.delete",
  },

  // Location Management
  "/api/v1/locations": {
    GET: "locations.read", // Public read access
    POST: "locations.create",
  },
  "/api/v1/locations/:id": {
    GET: "locations.read", // Public read access
    PUT: "locations.update",
    DELETE: "locations.delete",
  },

  // Route Management
  "/api/v1/routes": {
    GET: "routes.read",
    POST: "routes.create",
  },
  "/api/v1/routes/:id": {
    GET: "routes.read",
    PUT: "routes.update",
    DELETE: "routes.delete",
  },

  // Trip Management
  "/api/v1/trips": {
    GET: "trips.read", // Public read access
    POST: "trips.create",
  },
  "/api/v1/trips/:id": {
    GET: "trips.read", // Public read access
    PUT: "trips.update",
    DELETE: "trips.delete",
  },
  "/api/v1/trips/:id/progress": {
    PUT: "trips.update_status",
  },

  // Booking Management
  "/api/v1/bookings": {
    GET: "bookings.read",
    POST: "bookings.create",
  },
  "/api/v1/bookings/:id": {
    GET: "bookings.read",
    PUT: "bookings.update",
    DELETE: "bookings.delete",
  },
  "/api/v1/bookings/:id/cancel": {
    POST: "bookings.cancel",
  },
  "/api/v1/bookings/:id/rate": {
    POST: "bookings.rate",
  },

  // Payment Management
  "/api/v1/payments": {
    GET: "payments.read",
    POST: "payments.create",
  },
  "/api/v1/payments/:id": {
    GET: "payments.read",
  },
  "/api/v1/payments/:id/refund": {
    POST: "payments.refund",
  },
  "/api/v1/payment-methods": {
    GET: "payments.read",
    POST: "payments.create",
  },
  "/api/v1/payment-methods/:id": {
    DELETE: "payments.delete",
  },

  // Notification Management
  "/api/v1/notifications": {
    GET: "notifications.read",
    POST: "notifications.create",
  },
  "/api/v1/notifications/:id": {
    PUT: "notifications.update",
  },
  "/api/v1/notifications/bulk": {
    POST: "notifications.create",
  },

  // Analytics and Reporting
  "/api/v1/analytics": {
    GET: "analytics.read",
  },
  "/api/v1/analytics/routes": {
    GET: "analytics.read",
  },
  "/api/v1/analytics/drivers": {
    GET: "analytics.read",
  },
  "/api/v1/reports": {
    GET: "analytics.read",
    POST: "analytics.export",
  },
  "/api/v1/reports/revenue": {
    GET: "analytics.read",
  },
  "/api/v1/reports/occupancy": {
    GET: "analytics.read",
  },
};

// Public endpoints that don't require authentication
const PUBLIC_ENDPOINTS = [
  { path: "/api/v1/locations", method: "GET" },
  { path: "/api/v1/locations/:id", method: "GET" },
  { path: "/api/v1/routes", method: "GET" },
  { path: "/api/v1/routes/:id", method: "GET" },
  { path: "/api/v1/trips", method: "GET" },
  { path: "/api/v1/trips/:id", method: "GET" },
  { path: "/health", method: "GET" },
];

// Helper function to match route patterns
function matchRoute(
  path: string,
  method: string
): { permission?: string; isPublic: boolean } {
  // Check if it's a public endpoint
  const isPublic = PUBLIC_ENDPOINTS.some(
    (endpoint) => endpoint.path === path && endpoint.method === method
  );

  if (isPublic) {
    return { isPublic: true };
  }

  // Exact match first
  if (PERMISSION_MAP[path] && PERMISSION_MAP[path][method]) {
    return { permission: PERMISSION_MAP[path][method], isPublic: false };
  }

  // Pattern matching for routes with parameters
  for (const routePattern of Object.keys(PERMISSION_MAP)) {
    const patternParts = routePattern.split("/");
    const pathParts = path.split("/");

    if (patternParts.length !== pathParts.length) {
      continue;
    }

    let matches = true;
    for (let i = 0; i < patternParts.length; i++) {
      const patternPart = patternParts[i];
      const pathPart = pathParts[i];

      if (patternPart.startsWith(":")) {
        // Parameter match, continue
        continue;
      } else if (patternPart !== pathPart) {
        matches = false;
        break;
      }
    }

    if (matches && PERMISSION_MAP[routePattern][method]) {
      return {
        permission: PERMISSION_MAP[routePattern][method],
        isPublic: false,
      };
    }
  }

  return { isPublic: false };
}

// Main permission verification middleware
export const verifyPermission = (requiredPermission?: string) => {
  return async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const { permission, isPublic } = matchRoute(req.path, req.method);

      // If it's a public endpoint, allow access
      if (isPublic) {
        return next();
      }

      // Check if user is authenticated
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

      // Determine the required permission
      const permissionToCheck = requiredPermission || permission;

      if (!permissionToCheck) {
        // No specific permission required, allow access
        return next();
      }

      // Check if user has the required permission
      const userPermissions = req.sessionData.permissions.map(
        (perm: any) => perm.name
      );

      const hasPermission = userPermissions.includes(permissionToCheck);

      if (!hasPermission) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "INSUFFICIENT_PERMISSIONS",
            message: `Insufficient permissions. Required: ${permissionToCheck}`,
          },
        };
        res.status(HttpStatus.FORBIDDEN).json(response);
        return;
      }

      // User has permission, allow access
      next();
    } catch (error: any) {
      console.error("Permission verification error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "PERMISSION_VERIFICATION_FAILED",
          message: "Permission verification failed",
        },
      };
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response);
    }
  };
};

// Role-based access middleware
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
            message: `Insufficient permissions. Required roles: ${requiredRoles.join(
              ", "
            )}`,
          },
        };
        res.status(HttpStatus.FORBIDDEN).json(response);
        return;
      }

      next();
    } catch (error: any) {
      console.error("Role verification error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "ROLE_VERIFICATION_FAILED",
          message: "Role verification failed",
        },
      };
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response);
    }
  };
};

// Context-based permission middleware
export const requireContextPermission = (
  resourceType: string,
  action: string,
  getContextId: (req: Request) => string | undefined
) => {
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

      const contextId = getContextId(req);
      if (!contextId) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "CONTEXT_ID_REQUIRED",
            message: "Context ID is required for this operation",
          },
        };
        res.status(HttpStatus.BAD_REQUEST).json(response);
        return;
      }

      // Check context-based permission by calling permission service
      const permissionServiceUrl =
        process.env.PERMISSION_SERVICE_URL || "http://localhost:3003";
      const checkResponse = await fetch(
        `${permissionServiceUrl}/api/v1/permissions/check-context`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${
              (req as any).sessionData.tokens.accessToken
            }`,
          },
          body: JSON.stringify({
            userId: (req as any).sessionData.userId,
            permission: `${resourceType}.${action}`,
            contextType: resourceType,
            contextId,
          }),
        }
      );

      if (!checkResponse.ok) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "PERMISSION_CHECK_FAILED",
            message: "Failed to verify context permission",
          },
        };
        res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response);
        return;
      }

      const checkResult = (await checkResponse.json()) as ApiResponse<{
        hasPermission: boolean;
      }>;

      if (!checkResult.success || !checkResult.data?.hasPermission) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "INSUFFICIENT_CONTEXT_PERMISSIONS",
            message: `Insufficient permissions for ${resourceType} ${action} in this context`,
          },
        };
        res.status(HttpStatus.FORBIDDEN).json(response);
        return;
      }

      next();
    } catch (error: any) {
      console.error("Context permission verification error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "CONTEXT_PERMISSION_VERIFICATION_FAILED",
          message: "Context permission verification failed",
        },
      };
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response);
    }
  };
};

export default verifyPermission;
