// ============================================================================
// API GATEWAY CONFIGURATION
// ============================================================================

import { Utils } from "@josephboadi/transport-shared";

export interface ServiceConfig {
  name: string;
  url: string;
  timeout: number;
  retries: number;
}

export interface Config {
  port: number;
  nodeEnv: string;
  redisUrl: string;
  session: {
    secret: string;
    secret_key_one: string;
    secret_key_two: string;
    name: string;
    maxAge: number;
    secure: boolean;
    httpOnly: boolean;
    sameSite: "lax" | "strict" | "none";
  };
  jwt: {
    accessTokenSecret: string;
    refreshTokenSecret: string;
    issuer: string;
    audience: string;
  };
  services: {
    auth: ServiceConfig;
    user: ServiceConfig;
    permission: ServiceConfig;
    driver: ServiceConfig;
    location: ServiceConfig;
    route: ServiceConfig;
    trip: ServiceConfig;
    booking: ServiceConfig;
    payment: ServiceConfig;
    notification: ServiceConfig;
    analytics: ServiceConfig;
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
      port: Utils.getEnvNumber("PORT", 4000),
      nodeEnv: Utils.getEnvVar("NODE_ENV", "development"),
      redisUrl: Utils.getEnvVar("REDIS_URL", "redis://localhost:6379"),
      session: {
        secret: Utils.getEnvVar("SESSION_SECRET"),
        secret_key_one: Utils.getEnvVar("SECRET_KEY_ONE"),
        secret_key_two: Utils.getEnvVar("SECRET_KEY_TWO"),
        name: Utils.getEnvVar("SESSION_NAME", "transport-session"),
        maxAge: Utils.getEnvNumber("SESSION_MAX_AGE", 7 * 24 * 60 * 60 * 1000), // 7 days
        secure: Utils.getEnvBoolean("SESSION_SECURE", false),
        httpOnly: Utils.getEnvBoolean("SESSION_HTTP_ONLY", true),
        sameSite: Utils.getEnvVar("SESSION_SAME_SITE", "lax") as
          | "lax"
          | "strict"
          | "none",
      },
      jwt: {
        accessTokenSecret: Utils.getEnvVar("JWT_ACCESS_TOKEN_SECRET"),
        refreshTokenSecret: Utils.getEnvVar("JWT_REFRESH_TOKEN_SECRET"),
        issuer: Utils.getEnvVar("JWT_ISSUER", "transport-platform"),
        audience: Utils.getEnvVar("JWT_AUDIENCE", "transport-platform-users"),
      },
      services: {
        auth: {
          name: "auth-service",
          url: Utils.getEnvVar("AUTH_SERVICE_URL", "http://localhost:3001"),
          timeout: Utils.getEnvNumber("AUTH_SERVICE_TIMEOUT", 30000),
          retries: Utils.getEnvNumber("AUTH_SERVICE_RETRIES", 3),
        },
        user: {
          name: "user-service",
          url: Utils.getEnvVar("USER_SERVICE_URL", "http://localhost:3002"),
          timeout: Utils.getEnvNumber("USER_SERVICE_TIMEOUT", 30000),
          retries: Utils.getEnvNumber("USER_SERVICE_RETRIES", 3),
        },
        permission: {
          name: "permission-service",
          url: Utils.getEnvVar(
            "PERMISSION_SERVICE_URL",
            "http://localhost:3003"
          ),
          timeout: Utils.getEnvNumber("PERMISSION_SERVICE_TIMEOUT", 30000),
          retries: Utils.getEnvNumber("PERMISSION_SERVICE_RETRIES", 3),
        },
        driver: {
          name: "driver-service",
          url: Utils.getEnvVar("DRIVER_SERVICE_URL", "http://localhost:3004"),
          timeout: Utils.getEnvNumber("DRIVER_SERVICE_TIMEOUT", 30000),
          retries: Utils.getEnvNumber("DRIVER_SERVICE_RETRIES", 3),
        },
        location: {
          name: "location-service",
          url: Utils.getEnvVar("LOCATION_SERVICE_URL", "http://localhost:3005"),
          timeout: Utils.getEnvNumber("LOCATION_SERVICE_TIMEOUT", 30000),
          retries: Utils.getEnvNumber("LOCATION_SERVICE_RETRIES", 3),
        },
        route: {
          name: "route-service",
          url: Utils.getEnvVar("ROUTE_SERVICE_URL", "http://localhost:3006"),
          timeout: Utils.getEnvNumber("ROUTE_SERVICE_TIMEOUT", 30000),
          retries: Utils.getEnvNumber("ROUTE_SERVICE_RETRIES", 3),
        },
        trip: {
          name: "trip-service",
          url: Utils.getEnvVar("TRIP_SERVICE_URL", "http://localhost:3007"),
          timeout: Utils.getEnvNumber("TRIP_SERVICE_TIMEOUT", 30000),
          retries: Utils.getEnvNumber("TRIP_SERVICE_RETRIES", 3),
        },
        booking: {
          name: "booking-service",
          url: Utils.getEnvVar("BOOKING_SERVICE_URL", "http://localhost:3008"),
          timeout: Utils.getEnvNumber("BOOKING_SERVICE_TIMEOUT", 30000),
          retries: Utils.getEnvNumber("BOOKING_SERVICE_RETRIES", 3),
        },
        payment: {
          name: "payment-service",
          url: Utils.getEnvVar("PAYMENT_SERVICE_URL", "http://localhost:3009"),
          timeout: Utils.getEnvNumber("PAYMENT_SERVICE_TIMEOUT", 30000),
          retries: Utils.getEnvNumber("PAYMENT_SERVICE_RETRIES", 3),
        },
        notification: {
          name: "notification-service",
          url: Utils.getEnvVar(
            "NOTIFICATION_SERVICE_URL",
            "http://localhost:3010"
          ),
          timeout: Utils.getEnvNumber("NOTIFICATION_SERVICE_TIMEOUT", 30000),
          retries: Utils.getEnvNumber("NOTIFICATION_SERVICE_RETRIES", 3),
        },
        analytics: {
          name: "analytics-service",
          url: Utils.getEnvVar(
            "ANALYTICS_SERVICE_URL",
            "http://localhost:3011"
          ),
          timeout: Utils.getEnvNumber("ANALYTICS_SERVICE_TIMEOUT", 30000),
          retries: Utils.getEnvNumber("ANALYTICS_SERVICE_RETRIES", 3),
        },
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

  public static getServiceUrl(serviceName: keyof Config["services"]): string {
    const config = ConfigManager.get();
    return config.services[serviceName].url;
  }

  public static getServiceConfig(
    serviceName: keyof Config["services"]
  ): ServiceConfig {
    const config = ConfigManager.get();
    return config.services[serviceName];
  }
}

export default ConfigManager;
