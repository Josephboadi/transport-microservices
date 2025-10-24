// ============================================================================
// PERMISSION SERVICE APP
// ============================================================================

import compression from "compression";
import cors from "cors";
import express from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import morgan from "morgan";

import { ApiResponse, Database } from "@josephboadi/transport-shared";
import config from "./config";
import permissionRoutes from "./routes/permission.routes";

const app = express();

// Security middleware
app.use(helmet());

// CORS configuration
app.use(
  cors({
    origin: config.corsOrigin,
    credentials: true,
  })
);

// Compression middleware
app.use(compression());

// Body parsing middleware
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// Rate limiting
const limiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMax,
  message: {
    success: false,
    error: {
      code: "RATE_LIMIT_EXCEEDED",
      message: "Too many requests from this IP, please try again later.",
    },
  },
});
app.use(limiter);

// Logging middleware
if (config.nodeEnv === "development") {
  app.use(morgan("dev"));
} else {
  app.use(morgan("combined"));
}

// Health check endpoint
app.get("/health", async (req, res) => {
  try {
    const dbHealth = await Database.healthCheck();
    const response: ApiResponse = {
      success: true,
      data: {
        status: "healthy",
        timestamp: new Date().toISOString(),
        service: "permission-service",
        version: "1.0.0",
        database: dbHealth ? "connected" : "disconnected",
        rbacEnabled: true,
        supportedFeatures: [
          "role-management",
          "permission-management",
          "user-role-assignment",
          "context-based-permissions",
          "role-hierarchy",
          "bulk-operations",
        ],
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

// API routes
app.use("/api/v1", permissionRoutes);

// 404 handler
app.use("*", (req, res) => {
  const response: ApiResponse = {
    success: false,
    error: {
      code: "NOT_FOUND",
      message: "Endpoint not found",
    },
  };
  res.status(404).json(response);
});

// Error handler
app.use(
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
        message:
          config.nodeEnv === "development"
            ? error.message
            : "Internal server error",
      },
    };
    res.status(500).json(response);
  }
);

export default app;
