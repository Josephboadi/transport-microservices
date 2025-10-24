// ============================================================================
// PAYMENT SERVICE CONFIGURATION
// ============================================================================

import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || "3009", 10),
  nodeEnv: process.env.NODE_ENV || "development",

  // Database
  databaseUrl: process.env.DATABASE_URL,

  // CORS
  corsOrigin: process.env.CORS_ORIGIN?.split(",") || ["http://localhost:3000"],

  // Rate Limiting
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "900000", 10), // 15 minutes
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX || "100", 10),

  // Payment Gateway
  paystackSecretKey: process.env.PAYSTACK_SECRET_KEY || "sk_test_demo_key",
  paystackBaseUrl: process.env.PAYSTACK_BASE_URL || "https://api.paystack.co",

  // Service URLs
  userServiceUrl: process.env.USER_SERVICE_URL || "http://localhost:3002",
  bookingServiceUrl: process.env.BOOKING_SERVICE_URL || "http://localhost:3008",

  // API Configuration
  apiBaseUrl: process.env.API_BASE_URL || "http://localhost:3000",

  // Logging
  logLevel: process.env.LOG_LEVEL || "info",
};

export default config;
