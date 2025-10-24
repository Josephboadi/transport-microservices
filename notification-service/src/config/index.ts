// ============================================================================
// NOTIFICATION SERVICE CONFIGURATION
// ============================================================================

import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || "3010", 10),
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
  tripServiceUrl: process.env.TRIP_SERVICE_URL || "http://localhost:3007",
  bookingServiceUrl: process.env.BOOKING_SERVICE_URL || "http://localhost:3008",

  // Email Configuration
  emailProvider: process.env.EMAIL_PROVIDER || "smtp",
  smtpHost: process.env.SMTP_HOST || "localhost",
  smtpPort: parseInt(process.env.SMTP_PORT || "587", 10),
  smtpUser: process.env.SMTP_USER || "",
  smtpPassword: process.env.SMTP_PASSWORD || "",

  // SMS Configuration
  smsProvider: process.env.SMS_PROVIDER || "twilio",
  twilioAccountSid: process.env.TWILIO_ACCOUNT_SID || "",
  twilioAuthToken: process.env.TWILIO_AUTH_TOKEN || "",
  twilioPhoneNumber: process.env.TWILIO_PHONE_NUMBER || "",

  // Push Notification Configuration
  pushProvider: process.env.PUSH_PROVIDER || "fcm",
  fcmServerKey: process.env.FCM_SERVER_KEY || "",

  // Logging
  logLevel: process.env.LOG_LEVEL || "info",
};

export default config;
