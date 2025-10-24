// ============================================================================
// PROXY MIDDLEWARE
// ============================================================================

import { ApiResponse, HttpStatus } from "@josephboadi/transport-shared";
import { NextFunction, Request, Response } from "express";
import { createProxyMiddleware } from "http-proxy-middleware";
import ConfigManager from "../config";
import { SessionService } from "../services/session.service";

const zlib = require("zlib");

export const createServiceProxy = (
  serviceName:
    | "auth"
    | "user"
    | "permission"
    | "driver"
    | "location"
    | "route"
    | "trip"
    | "booking"
    | "payment"
    | "notification"
    | "analytics"
) => {
  const serviceConfig = ConfigManager.getServiceConfig(serviceName);

  return createProxyMiddleware({
    target: serviceConfig.url,
    changeOrigin: true,
    timeout: serviceConfig.timeout,

    // Handle errors
    onError: (err, req, res) => {
      console.error(`Proxy error for ${serviceName}:`, err);

      const response: ApiResponse = {
        success: false,
        error: {
          code: "SERVICE_UNAVAILABLE",
          message: `${serviceName} is currently unavailable`,
        },
      };

      res.status(HttpStatus.SERVICE_UNAVAILABLE).json(response);
    },

    // Handle timeouts
    onProxyReq: (proxyReq, req, res) => {
      // Add authentication headers if session exists
      if ((req as any).sessionData) {
        const sessionData = (req as any).sessionData;

        // Add user context headers
        proxyReq.setHeader("X-User-ID", sessionData.userId);
        proxyReq.setHeader("X-User-Email", sessionData.email);
        proxyReq.setHeader("X-User-Type", sessionData.userType);

        // Add user roles
        const roles = sessionData.roles.map((role: any) => role.name);
        proxyReq.setHeader("X-User-Roles", JSON.stringify(roles));

        // Add user permissions
        const permissions = sessionData.permissions.map(
          (permission: any) => permission.name
        );
        proxyReq.setHeader("X-User-Permissions", JSON.stringify(permissions));

        // Add authorization header with access token
        proxyReq.setHeader(
          "Authorization",
          `Bearer ${sessionData.tokens.accessToken}`
        );
      }

      // Add request tracking headers
      proxyReq.setHeader("X-Request-ID", generateRequestId());
      proxyReq.setHeader(
        "X-Forwarded-For",
        req.ip || req.connection.remoteAddress || "unknown"
      );
      proxyReq.setHeader("X-Forwarded-Proto", req.protocol);
      proxyReq.setHeader("X-Forwarded-Host", req.get("host") || "");
    },

    // Handle responses
    onProxyRes: (proxyRes, req, res) => {
      // Add CORS headers if needed
      const config = ConfigManager.get();
      if (config.cors.origin.length > 0) {
        res.setHeader(
          "Access-Control-Allow-Origin",
          config.cors.origin.join(", ")
        );
        res.setHeader(
          "Access-Control-Allow-Credentials",
          config.cors.credentials.toString()
        );
      }

      // Log the response
      console.log(
        `${req.method} ${req.path} -> ${serviceName} ${proxyRes.statusCode}`
      );
    },

    // Path rewrite
    pathRewrite: (path, req) => {
      console.log("Path before rewrite========================", path);
      // Remove the /api/v1 prefix when forwarding to services
      // return path.replace(/^\/api\/v1\/[^\/]+/, "");
      return path;
    },
  });
};

// Auth service proxy with special handling for login/register
export const authServiceProxy = createProxyMiddleware({
  target: ConfigManager.getServiceConfig("auth").url,
  changeOrigin: true,
  timeout: ConfigManager.getServiceConfig("auth").timeout,
  selfHandleResponse: true, // We need to handle the response ourselves

  onError: (err, req, res) => {
    console.error("Proxy error for auth-service:", err);

    const response: ApiResponse = {
      success: false,
      error: {
        code: "SERVICE_UNAVAILABLE",
        message: "Authentication service is currently unavailable",
      },
    };

    res.status(HttpStatus.SERVICE_UNAVAILABLE).json(response);
  },

  onProxyReq: (proxyReq, req, res) => {
    // Add request tracking headers
    proxyReq.setHeader("X-Request-ID", generateRequestId());
    proxyReq.setHeader(
      "X-Forwarded-For",
      req.ip || req.connection.remoteAddress || "unknown"
    );
    proxyReq.setHeader("X-Forwarded-Proto", req.protocol);
    proxyReq.setHeader("X-Forwarded-Host", req.get("host") || "");
  },

  onProxyRes: (proxyRes, req, res) => {
    let body = Buffer.alloc(0);

    proxyRes.on("data", (chunk) => {
      body = Buffer.concat([body, chunk]);
    });

    proxyRes.on("end", async () => {
      try {
        // Check if response is gzipped
        const contentEncoding = proxyRes.headers["content-encoding"];
        let decompressedBody = body;

        if (contentEncoding === "gzip" || contentEncoding === "deflate") {
          try {
            decompressedBody = zlib.gunzipSync(body);
          } catch (decompressError) {
            console.error("Failed to decompress response:", decompressError);
            // Continue with original body if decompression fails
          }
        }

        const bodyString = decompressedBody.toString();

        // Check if response body is empty or not JSON
        if (!bodyString || bodyString.trim() === "") {
          console.error("Empty response body from auth service");
          res.status(proxyRes.statusCode || 500).json({
            success: false,
            error: {
              code: "EMPTY_RESPONSE",
              message: "Received empty response from authentication service",
            },
          });
          return;
        }

        let responseData;
        try {
          responseData = JSON.parse(bodyString);
        } catch (parseError) {
          console.error("❌ Invalid JSON response from auth service:");
          console.error("Response body:", bodyString);
          console.error("Parse error:", (parseError as Error).message);
          console.error("Response status:", proxyRes.statusCode);
          console.error("Response headers:", proxyRes.headers);
          res.status(proxyRes.statusCode || 500).json({
            success: false,
            error: {
              code: "INVALID_JSON_RESPONSE",
              message:
                "Received invalid JSON response from authentication service",
              details: bodyString.substring(0, 500), // First 500 chars for debugging
            },
          });
          return;
        }

        // Check if this is a successful login/register response

        const isAuthEndpoint =
          req.path === "/api/v1/auth/login" ||
          req.path === "/api/v1/auth/register";
        const isSuccess =
          responseData.success &&
          responseData.data &&
          responseData.data.user &&
          responseData.data.tokens;

        if (isAuthEndpoint && isSuccess) {
          const { user, tokens } = responseData.data;

          // Generate session ID
          const sessionId = generateSessionId();

          try {
            // Create session in Redis
            await SessionService.createSession(
              sessionId,
              user,
              responseData.data.roles || [],
              responseData.data.permissions || [],
              tokens
            );

            // Set session cookie for automatic browser management
            const config = ConfigManager.get();
            const cookieOptions = {
              maxAge: config.session.maxAge,
              httpOnly: true, // Prevent client-side access (secure)
              secure: false, // Allow HTTP for development
              sameSite: "none" as const, // Allow cross-site requests
              path: "/", // Available for all paths
            };

            // req.session.id = sessionId;

            res.cookie("sessionId", sessionId, cookieOptions);

            // Verify cookie was set by checking response headers
            const setCookieHeader = res.getHeader("set-cookie");

            // Set session ID in response header as well
            res.setHeader("X-Session-ID", sessionId);

            // Add sessionId to response data for client
            responseData.sessionId = sessionId;
          } catch (error) {
            console.error("❌ Failed to create session:", error);
            console.error("Session creation error details:", {
              sessionId,
              userId: user.id,
              error: (error as Error).message,
            });
          }
        }

        // Add CORS headers
        const config = ConfigManager.get();
        if (config.cors.origin.length > 0) {
          res.setHeader(
            "Access-Control-Allow-Origin",
            config.cors.origin.join(", ")
          );
          res.setHeader(
            "Access-Control-Allow-Credentials",
            config.cors.credentials.toString()
          );
        }

        // Send the response
        res.status(proxyRes.statusCode || 200).json(responseData);

        console.log(
          `${req.method} ${req.path} -> auth-service ${proxyRes.statusCode}`
        );
      } catch (error) {
        console.error("Error processing auth response:", error);
        res.status(500).json({
          success: false,
          error: {
            code: "RESPONSE_PROCESSING_ERROR",
            message: "Failed to process authentication response",
          },
        });
      }
    });
  },

  pathRewrite: (path, req) => {
    // Keep the path as is for auth service
    return path;
  },
});

// Auth handler - now just passes through, session creation handled in proxy
export const authHandler = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  next();
};

// Logout handler
export const logoutHandler = async (req: any, res: Response) => {
  try {
    const sessionId =
      req.cookies?.sessionId || (req.headers["x-session-id"] as string);

    if (sessionId) {
      await SessionService.deleteSession(sessionId);

      req.session.sessionId = "";
      // Clear session cookie
      res.clearCookie("sessionId");

      const response: ApiResponse = {
        success: true,
        data: { message: "Logged out successfully" },
      };

      res.status(HttpStatus.OK).json(response);
    } else {
      const response: ApiResponse = {
        success: false,
        error: {
          code: "NO_SESSION",
          message: "No active session found",
        },
      };

      res.status(HttpStatus.BAD_REQUEST).json(response);
    }
  } catch (error: any) {
    console.error("Logout error:", error);
    const response: ApiResponse = {
      success: false,
      error: {
        code: "LOGOUT_FAILED",
        message: "Failed to logout",
      },
    };
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response);
  }
};

// Utility functions
export function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

export function generateSessionId(): string {
  return `sess_${Date.now()}_${Math.random().toString(36).substr(2, 16)}`;
}

export default createServiceProxy;
