// ============================================================================
// TRIP SERVICE CONFIGURATION
// ============================================================================

import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || "3007", 10),
  nodeEnv: process.env.NODE_ENV || "development",

  // Database
  databaseUrl:
    process.env.DATABASE_URL,

  // CORS
  corsOrigin: process.env.CORS_ORIGIN?.split(",") || ["http://localhost:3000"],

  // Rate Limiting
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "900000", 10), // 15 minutes
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX || "100", 10),

  // Service URLs
  userServiceUrl: process.env.USER_SERVICE_URL || "http://localhost:3002",
  permissionServiceUrl:
    process.env.PERMISSION_SERVICE_URL || "http://localhost:3003",
  locationServiceUrl:
    process.env.LOCATION_SERVICE_URL || "http://localhost:3005",
  routeServiceUrl: process.env.ROUTE_SERVICE_URL || "http://localhost:3006",

  // Logging
  logLevel: process.env.LOG_LEVEL || "info",
};

export default config;
