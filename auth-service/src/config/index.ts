// ============================================================================
// AUTH SERVICE CONFIGURATION
// ============================================================================

import { AuthUtils, Utils } from "@josephboadi/transport-shared";

export interface Config {
  port: number;
  nodeEnv: string;
  databaseUrl: string;
  redisUrl: string;
  jwt: {
    accessTokenSecret: string;
    refreshTokenSecret: string;
    accessTokenExpiry: string;
    refreshTokenExpiry: string;
    issuer: string;
    audience: string;
  };
  email: {
    host: string;
    port: number;
    secure: boolean;
    user: string;
    pass: string;
    from: string;
  };
  sms: {
    accountSid: string;
    authToken: string;
    from: string;
  };
  rateLimit: {
    windowMs: number;
    max: number;
  };
  cors: {
    origin: string[];
    credentials: boolean;
  };
}

class ConfigManager {
  private static config: Config;

  public static load(): Config {
    if (ConfigManager.config) {
      return ConfigManager.config;
    }

    ConfigManager.config = {
      port: Utils.getEnvNumber("PORT", 3001),
      nodeEnv: Utils.getEnvVar("NODE_ENV", "development"),
      databaseUrl: Utils.getEnvVar("DATABASE_URL"),
      redisUrl: Utils.getEnvVar("REDIS_URL", "redis://localhost:6379"),
      jwt: {
        accessTokenSecret: Utils.getEnvVar("JWT_ACCESS_TOKEN_SECRET"),
        refreshTokenSecret: Utils.getEnvVar("JWT_REFRESH_TOKEN_SECRET"),
        accessTokenExpiry: Utils.getEnvVar("JWT_ACCESS_TOKEN_EXPIRY", "15m"),
        refreshTokenExpiry: Utils.getEnvVar("JWT_REFRESH_TOKEN_EXPIRY", "7d"),
        issuer: Utils.getEnvVar("JWT_ISSUER", "transport-platform"),
        audience: Utils.getEnvVar("JWT_AUDIENCE", "transport-platform-users"),
      },
      email: {
        host: Utils.getEnvVar("EMAIL_HOST", "smtp.gmail.com"),
        port: Utils.getEnvNumber("EMAIL_PORT", 587),
        secure: Utils.getEnvBoolean("EMAIL_SECURE", false),
        user: Utils.getEnvVar("EMAIL_USER"),
        pass: Utils.getEnvVar("EMAIL_PASS"),
        from: Utils.getEnvVar("EMAIL_FROM", "noreply@transportplatform.com"),
      },
      sms: {
        accountSid: Utils.getEnvVar("TWILIO_ACCOUNT_SID"),
        authToken: Utils.getEnvVar("TWILIO_AUTH_TOKEN"),
        from: Utils.getEnvVar("TWILIO_FROM_NUMBER"),
      },
      rateLimit: {
        windowMs: Utils.getEnvNumber("RATE_LIMIT_WINDOW_MS", 900000), // 15 minutes
        max: Utils.getEnvNumber("RATE_LIMIT_MAX", 100),
      },
      cors: {
        origin: Utils.getEnvVar("CORS_ORIGIN", "http://localhost:3000").split(
          ","
        ),
        credentials: Utils.getEnvBoolean("CORS_CREDENTIALS", true),
      },
    };

    // Initialize AuthUtils with JWT configuration
    AuthUtils.initialize(ConfigManager.config.jwt);

    return ConfigManager.config;
  }

  public static get(): Config {
    if (!ConfigManager.config) {
      throw new Error("Configuration not loaded. Call load() first.");
    }
    return ConfigManager.config;
  }

  public static isDevelopment(): boolean {
    return ConfigManager.get().nodeEnv === "development";
  }

  public static isProduction(): boolean {
    return ConfigManager.get().nodeEnv === "production";
  }

  public static isTest(): boolean {
    return ConfigManager.get().nodeEnv === "test";
  }
}

export default ConfigManager;
