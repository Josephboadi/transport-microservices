// ============================================================================
// API GATEWAY APPLICATION
// ============================================================================

import compression from "compression";
import ConnectRedis from "connect-redis";
import cookieParser from "cookie-parser";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import session from "express-session";
import helmet from "helmet";
import morgan from "morgan";

// Load environment variables
dotenv.config();

import { ApiResponse } from "@josephboadi/transport-shared";
import ConfigManager from "./config";
import { verifyPermission } from "./middleware/permission.middleware";
import {
  authServiceProxy,
  createServiceProxy,
  generateSessionId,
  logoutHandler,
} from "./middleware/proxy.middleware";
import { sessionMiddleware } from "./middleware/session.middleware";
import SessionService from "./services/session.service";
// import { type } from '../../../../bus_transport_validations';
import axios from "axios";
import cookieSession from "cookie-session";

class App {
  public app: express.Application;
  private config = ConfigManager.get();

  constructor() {
    this.app = express();
    this.initializeMiddlewares();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private async initializeMiddlewares(): Promise<void> {}

  // private async initializeRoutes(): void {
  private async initializeRoutes(): Promise<void> {
    // Initialize SessionService first to ensure Redis client is available
    await SessionService.initialize();
    // Security middleware
    this.app.use(helmet());

    // CORS configuration
    this.app.use(
      cors({
        origin: this.config.cors.origin,
        credentials: this.config.cors.credentials,
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
        allowedHeaders: [
          "Content-Type",
          "Authorization",
          "X-Requested-With",
          "X-Session-ID",
        ],
      })
    );

    // Compression middleware
    this.app.use(compression());

    // Body parsing middleware
    this.app.use(express.json({ limit: "10mb" }));
    this.app.use(express.urlencoded({ extended: true, limit: "10mb" }));
    // Cookie parsing middleware
    this.app.use(cookieParser());
    this.app.use(
      cookieSession({
        name: "session",
        keys: [
          `${this.config.session.secret_key_one}`,
          `${this.config.session.secret_key_two}`,
        ],
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        httpOnly: true,
        secure: this.config.nodeEnv === "production",
        sameSite: this.config.nodeEnv === "production" ? "none" : "lax",
      })
    );

    // Session configuration with Redis store
    // Create RedisStore constructor

    // Get the Redis client from SessionService
    const redisClient = SessionService.getRedisClient();
    const RedisStore = new ConnectRedis({
      client: redisClient,
      prefix: "session",
    });

    this.app.use(
      session({
        store: RedisStore,
        name: this.config.session.name,
        secret: this.config.session.secret,
        resave: false,
        saveUninitialized: false,
        rolling: true,
        cookie: {
          maxAge: this.config.session.maxAge,
          secure: this.config.session.secure,
          httpOnly: this.config.session.httpOnly,
          sameSite: this.config.session.sameSite,
        },
      })
    );

    // Logging middleware
    if (ConfigManager.isDevelopment()) {
      this.app.use(morgan("dev"));
    } else {
      this.app.use(morgan("combined"));
    }
    // Session validation middleware
    this.app.use(sessionMiddleware);
    // Health check endpoint
    this.app.get("/health", async (req, res) => {
      try {
        const sessionStats = await SessionService.getSessionStats();
        const response: ApiResponse = {
          success: true,
          data: {
            status: "healthy",
            timestamp: new Date().toISOString(),
            service: "api-gateway",
            version: "1.0.0",
            sessionStats,
          },
        };
        res.status(200).json(response);
      } catch (error) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "HEALTH_CHECK_FAILED",
            message: "Health check failed",
          },
        };
        res.status(503).json(response);
      }
    });

    this.app.post("/api/v1/register", async (req: any, res) => {
      try {
        const response = await axios.post(
          `${this.config.services.auth.url}/api/v1/auth/register`,
          req.body
        );

        // Store tokens in session
        if (response.data.success && response.data.data) {
          const { user, tokens } = response.data;

          // Generate session ID
          const sessionId = generateSessionId();

          try {
            // Create session in Redis
            await SessionService.createSession(
              sessionId,
              user,
              response.data.roles || [],
              response.data.permissions || [],
              tokens
            );

            // Set session cookie for automatic browser management
            const config = ConfigManager.get();
            const cookieOptions = {
              maxAge: config.session.maxAge,
              httpOnly: true, // Prevent client-side access (secure)
              secure: false, // Allow HTTP for development
              sameSite: "lax" as const, // Allow cross-site requests
              path: "/", // Available for all paths
            };

            // req.session.id = sessionId;

            res.cookie("sessionId", sessionId, cookieOptions);

            // Verify cookie was set by checking response headers
            const setCookieHeader = res.getHeader("set-cookie");
            // Set session ID in response header as well
            res.setHeader("X-Session-ID", sessionId);

            // Add sessionId to response data for client
            req.session.sessionId = sessionId;
          } catch (error) {
            console.error("❌ Failed to create session:", error);
            console.error("Session creation error details:", {
              sessionId,
              userId: user.id,
              error: (error as Error).message,
            });
          }

          res.json({
            success: true,
            data: {
              user: response.data.data.user,
            },
            message: "Login successful",
            sessionId,
          });
        }
      } catch (error: any) {
        // const status = error.response?.status || 500;
        // const errorData = error.response?.data || {
        //   error: "Registration failed",
        // };
        // res.status(status).json(errorData);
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

    this.app.post("/api/v1/login", async (req: any, res) => {
      try {
        const response = await axios.post(
          `${this.config.services.auth.url}/api/v1/auth/login`,
          req.body
        );

        // Store tokens in session
        if (response.data.success && response.data.data) {
          const { user, tokens, roles, permissions } = response.data.data;

          // Generate session ID
          const sessionId = generateSessionId();

          try {
            // Create session in Redis
            await SessionService.createSession(
              sessionId,
              user,
              roles || [],
              permissions || [],
              tokens
            );

            // Set session cookie for automatic browser management
            const config = ConfigManager.get();
            const cookieOptions = {
              maxAge: config.session.maxAge,
              httpOnly: true, // Prevent client-side access (secure)
              secure: false, // Allow HTTP for development
              sameSite: "lax" as const, // Allow cross-site requests
              path: "/", // Available for all paths
            };

            // req.session.id = sessionId;

            res.cookie("sessionId", sessionId, cookieOptions);
            // Verify cookie was set by checking response headers

            const setCookieHeader = res.getHeader("set-cookie");
            // Set session ID in response header as well

            res.setHeader("X-Session-ID", sessionId);
            // Add sessionId to response data for client
            req.session.sessionId = sessionId;
          } catch (error) {
            console.error("❌ Failed to create session:", error);
            console.error("Session creation error details:", {
              sessionId,
              userId: user.id,
              error: (error as Error).message,
            });
          }

          res.json({
            success: true,
            data: {
              user: response.data.data.user,
            },
            message: "Login successful",
            sessionId,
          });
        }
      } catch (error: any) {
        // const status = error.response?.status || 500;
        // const errorData = error.response?.data || { error: "Login failed" };
        // res.status(status).json(errorData);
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

    // Session info endpoint (accepts sessionId from header, cookie, or query param for testing)
    this.app.get("/api/v1/session", async (req: any, res) => {
      try {
        console.log("=== SESSION ROUTE CALLED ===");
        console.log("Cookies:", req.cookies);
        console.log("Headers:", req.headers);
        console.log("Query:", req.query);

        // Get session ID from multiple sources for testing
        const sessionId =
          req.cookies?.sessionId ||
          (req.headers["x-session-id"] as string) ||
          (req.query.sessionId as string);

        console.log("Final sessionId:", sessionId);

        if (!sessionId) {
          const response: ApiResponse = {
            success: false,
            error: {
              code: "SESSION_REQUIRED",
              message:
                "Session ID required (cookie, X-Session-ID header, or sessionId query param)",
            },
          };
          return res.status(401).json(response);
        }

        // Validate session manually
        console.log(`Validating session: ${sessionId}`);
        const { session, tokensRefreshed } =
          await SessionService.validateAndRefreshSession(sessionId);

        console.log(`Session validation result:`, !!session);
        if (session) {
          console.log(
            `Session user: ${session.userId}, roles:`,
            session.roles?.map((r) => r.name)
          );
        }

        if (!session) {
          console.log(`Session not found or invalid: ${sessionId}`);
          const response: ApiResponse = {
            success: false,
            error: {
              code: "SESSION_INVALID",
              message: "Invalid or expired session",
            },
          };
          return res.status(401).json(response);
        }

        // If tokens were refreshed, set new tokens in response headers
        if (tokensRefreshed) {
          res.setHeader("X-New-Access-Token", session.tokens.accessToken);
          res.setHeader("X-New-Refresh-Token", session.tokens.refreshToken);
        }

        const response: ApiResponse = {
          success: true,
          data: {
            user: {
              id: session.userId,
              email: session.email,
              userType: session.userType,
            },
            roles: session.roles.map((role: any) => ({
              id: role.id,
              name: role.name,
              displayName: role.displayName,
            })),
            permissions: session.permissions.map((permission: any) => ({
              id: permission.id,
              name: permission.name,
              displayName: permission.displayName,
            })),
            createdAt: session.createdAt,
            lastAccessedAt: session.lastAccessedAt,
          },
        };
        res.status(200).json(response);
      } catch (error: any) {
        console.log(error);
        const response: ApiResponse = {
          success: false,
          error: {
            code: "SESSION_INFO_FAILED",
            message: "Failed to get session info",
          },
        };
        res.status(500).json(response);
      }
    });

    // Authentication routes with special handling
    // this.app.use("/api/v1/auth", authHandler, authServiceProxy);
    this.app.use("/api/v1/auth", async (req, res, next) => {
      const response = await authServiceProxy(req, res, next);

      console.log(
        "Response from app=============================================, ",
        response
      );
    });

    // Logout endpoint
    this.app.post("/api/v1/logout", logoutHandler);

    // User service routes (with permission verification)
    this.app.use(
      "/api/v1/users",
      verifyPermission(),
      createServiceProxy("user")
    );

    // Permission service routes (with permission verification)
    this.app.use(
      "/api/v1/permissions",
      verifyPermission(),
      createServiceProxy("permission")
    );
    this.app.use(
      "/api/v1/roles",
      verifyPermission(),
      createServiceProxy("permission")
    );

    // Driver service routes (with permission verification)
    this.app.use(
      "/api/v1/drivers",
      verifyPermission(),
      createServiceProxy("driver")
    );
    this.app.use(
      "/api/v1/vehicles",
      verifyPermission(),
      createServiceProxy("driver")
    );

    // Location service routes (mixed authentication with permission verification)
    this.app.use(
      "/api/v1/locations",
      verifyPermission(),
      createServiceProxy("location")
    );

    // Route service routes (with permission verification)
    this.app.use(
      "/api/v1/routes",
      verifyPermission(),
      createServiceProxy("route")
    );

    // Trip service routes (mixed authentication with permission verification)
    this.app.use(
      "/api/v1/trips",
      verifyPermission(),
      createServiceProxy("trip")
    );

    // Booking service routes (with permission verification)
    this.app.use(
      "/api/v1/bookings",
      verifyPermission(),
      createServiceProxy("booking")
    );

    // Payment service routes (with permission verification)
    this.app.use(
      "/api/v1/payments",
      verifyPermission(),
      createServiceProxy("payment")
    );
    this.app.use(
      "/api/v1/payment-methods",
      verifyPermission(),
      createServiceProxy("payment")
    );

    // Notification service routes (with permission verification)
    this.app.use(
      "/api/v1/notifications",
      verifyPermission(),
      createServiceProxy("notification")
    );

    // Analytics service routes (with permission verification)
    this.app.use(
      "/api/v1/analytics",
      verifyPermission(),
      createServiceProxy("analytics")
    );
    this.app.use(
      "/api/v1/reports",
      verifyPermission(),
      createServiceProxy("analytics")
    );

    // 404 handler
    this.app.use("*", (req, res) => {
      const response: ApiResponse = {
        success: false,
        error: {
          code: "NOT_FOUND",
          message: "Endpoint not found",
        },
      };
      res.status(404).json(response);
    });
  }

  private initializeErrorHandling(): void {
    // Global error handler
    this.app.use(
      (
        error: any,
        req: express.Request,
        res: express.Response,
        next: express.NextFunction
      ) => {
        console.error("Unhandled error:", error);

        const response: ApiResponse = {
          success: false,
          error: {
            code: "INTERNAL_ERROR",
            message: ConfigManager.isDevelopment()
              ? error.message
              : "Internal server error",
          },
        };

        res.status(500).json(response);
      }
    );
  }

  public async start(): Promise<void> {
    try {
      // Start server
      this.app.listen(this.config.port, () => {
        console.log(`🚀 API Gateway running on port ${this.config.port}`);
        console.log(`📊 Environment: ${this.config.nodeEnv}`);
        console.log(
          `🔗 Health check: http://localhost:${this.config.port}/health`
        );
        console.log(`🔐 Session management: Enabled`);
        console.log(`📡 Services:`);
        console.log(`   - Auth Service: ${this.config.services.auth.url}`);
        console.log(`   - User Service: ${this.config.services.user.url}`);
        console.log(
          `   - Permission Service: ${this.config.services.permission.url}`
        );
        console.log(`   - Driver Service: ${this.config.services.driver.url}`);
        console.log(
          `   - Location Service: ${this.config.services.location.url}`
        );
        console.log(`   - Route Service: ${this.config.services.route.url}`);
        console.log(`   - Trip Service: ${this.config.services.trip.url}`);
        console.log(
          `   - Booking Service: ${this.config.services.booking.url}`
        );
        console.log(
          `   - Payment Service: ${this.config.services.payment.url}`
        );
        console.log(
          `   - Notification Service: ${this.config.services.notification.url}`
        );
        console.log(
          `   - Analytics Service: ${this.config.services.analytics.url}`
        );
      });
    } catch (error) {
      console.error("Failed to start server:", error);
      process.exit(1);
    }
  }

  public async shutdown(): Promise<void> {
    try {
      console.log("Shutting down API Gateway...");
      await SessionService.disconnect();
      console.log("API Gateway shutdown complete");
    } catch (error) {
      console.error("Error during shutdown:", error);
    }
  }
}

export default App;
