// ============================================================================
// AUTH SERVICE APPLICATION
// ============================================================================

import compression from "compression";
import cors from "cors";
import dotenv from "dotenv";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";

// Load environment variables
dotenv.config();

import { ApiResponse, Database } from "@josephboadi/transport-shared";
import ConfigManager from "./config";
import authRoutes from "./routes/auth.routes";

class App {
  public app: express.Application;
  private config = ConfigManager.load();

  constructor() {
    this.app = express();
    this.initializeMiddlewares();
    this.initializeRoutes();
    this.initializeErrorHandling();
  }

  private initializeMiddlewares(): void {
    // Security middleware
    this.app.use(helmet());

    // CORS configuration
    this.app.use(
      cors({
        origin: this.config.cors.origin,
        credentials: this.config.cors.credentials,
        methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
      })
    );

    // Compression middleware
    this.app.use(compression());

    // Body parsing middleware
    this.app.use(express.json({ limit: "10mb" }));
    this.app.use(express.urlencoded({ extended: true, limit: "10mb" }));

    // Logging middleware
    if (ConfigManager.isDevelopment()) {
      this.app.use(morgan("dev"));
    } else {
      this.app.use(morgan("combined"));
    }

    // Health check endpoint
    this.app.get("/health", async (req, res) => {
      try {
        const dbHealth = await Database.healthCheck();
        const response: ApiResponse = {
          success: true,
          data: {
            status: "healthy",
            timestamp: new Date().toISOString(),
            service: "auth-service",
            version: "1.0.0",
            database: dbHealth ? "connected" : "disconnected",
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
  }

  private initializeRoutes(): void {
    // API routes
    this.app.use("/api/v1/auth", authRoutes);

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
      // Initialize database connection
      Database.getInstance();

      // Start server
      this.app.listen(this.config.port, () => {
        console.log(`🚀 Auth Service running on port ${this.config.port}`);
        console.log(`📊 Environment: ${this.config.nodeEnv}`);
        console.log(
          `🔗 Health check: http://localhost:${this.config.port}/health`
        );
      });
    } catch (error) {
      console.error("Failed to start server:", error);
      process.exit(1);
    }
  }
}

export default App;
