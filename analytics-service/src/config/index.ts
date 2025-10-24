// ============================================================================
// ANALYTICS SERVICE CONFIGURATION
// ============================================================================

import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || "3011", 10),
  nodeEnv: process.env.NODE_ENV || "development",

  // Database
  databaseUrl: process.env.DATABASE_URL,

  // CORS
  corsOrigin: process.env.CORS_ORIGIN?.split(",") || ["http://localhost:3000"],

  // Rate Limiting
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "900000", 10), // 15 minutes
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX || "100", 10),

  // Service URLs
  userServiceUrl: process.env.USER_SERVICE_URL || "http://localhost:3002",
  routeServiceUrl: process.env.ROUTE_SERVICE_URL || "http://localhost:3005",
  tripServiceUrl: process.env.TRIP_SERVICE_URL || "http://localhost:3007",
  bookingServiceUrl: process.env.BOOKING_SERVICE_URL || "http://localhost:3008",
  paymentServiceUrl: process.env.PAYMENT_SERVICE_URL || "http://localhost:3009",

  // Analytics Configuration
  analyticsRetentionDays: parseInt(
    process.env.ANALYTICS_RETENTION_DAYS || "365",
    10
  ),
  reportCacheTtl: parseInt(process.env.REPORT_CACHE_TTL || "3600", 10), // 1 hour

  // Export Configuration
  exportMaxRows: parseInt(process.env.EXPORT_MAX_ROWS || "10000", 10),
  exportFormats: process.env.EXPORT_FORMATS?.split(",") || ["csv", "json"],

  // Logging
  logLevel: process.env.LOG_LEVEL || "info",
};

export default config;
