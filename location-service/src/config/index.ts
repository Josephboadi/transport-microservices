// ============================================================================
// LOCATION SERVICE CONFIGURATION
// ============================================================================

import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || "3005", 10),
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
  permissionServiceUrl:
    process.env.PERMISSION_SERVICE_URL || "http://localhost:3003",

  // Logging
  logLevel: process.env.LOG_LEVEL || "info",

  // Validation
  validation: {
    locationNameMinLength: parseInt(
      process.env.LOCATION_NAME_MIN_LENGTH || "1",
      10
    ),
    locationNameMaxLength: parseInt(
      process.env.LOCATION_NAME_MAX_LENGTH || "255",
      10
    ),
    addressMinLength: parseInt(process.env.ADDRESS_MIN_LENGTH || "5", 10),
    addressMaxLength: parseInt(process.env.ADDRESS_MAX_LENGTH || "1000", 10),
    searchRadiusMax: parseInt(process.env.SEARCH_RADIUS_MAX || "100", 10), // Max 100km
  },
};

export default config;
