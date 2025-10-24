// ============================================================================
// DRIVER SERVICE CONFIGURATION
// ============================================================================

import dotenv from "dotenv";

dotenv.config();

export const config = {
  port: parseInt(process.env.PORT || "3004", 10),
  nodeEnv: process.env.NODE_ENV || "development",

  // Database
  databaseUrl: process.env.DATABASE_URL,

  // CORS
  corsOrigin: process.env.CORS_ORIGIN?.split(",") || ["http://localhost:3000"],

  // Rate Limiting
  rateLimitWindowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || "900000", 10), // 15 minutes
  rateLimitMax: parseInt(process.env.RATE_LIMIT_MAX || "100", 10),

  // File Upload
  maxFileSize: parseInt(process.env.MAX_FILE_SIZE || "5242880", 10), // 5MB
  allowedFileTypes: process.env.ALLOWED_FILE_TYPES?.split(",") || [
    "image/jpeg",
    "image/png",
    "application/pdf",
  ],

  // Service URLs
  userServiceUrl: process.env.USER_SERVICE_URL || "http://localhost:3002",
  permissionServiceUrl:
    process.env.PERMISSION_SERVICE_URL || "http://localhost:3003",

  // Logging
  logLevel: process.env.LOG_LEVEL || "info",

  // Security
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || "12", 10),

  // Validation
  validation: {
    licenseNumberMinLength: parseInt(
      process.env.LICENSE_NUMBER_MIN_LENGTH || "5",
      10
    ),
    licenseNumberMaxLength: parseInt(
      process.env.LICENSE_NUMBER_MAX_LENGTH || "50",
      10
    ),
    emergencyContactNameMaxLength: parseInt(
      process.env.EMERGENCY_CONTACT_NAME_MAX_LENGTH || "255",
      10
    ),
    emergencyContactPhoneMaxLength: parseInt(
      process.env.EMERGENCY_CONTACT_PHONE_MAX_LENGTH || "20",
      10
    ),
    vehicleCapacityMin: parseInt(process.env.VEHICLE_CAPACITY_MIN || "1", 10),
    vehicleCapacityMax: parseInt(process.env.VEHICLE_CAPACITY_MAX || "100", 10),
    vehicleYearMin: parseInt(process.env.VEHICLE_YEAR_MIN || "1900", 10),
    vehicleYearMax: new Date().getFullYear() + 1,
  },
};

export default config;
