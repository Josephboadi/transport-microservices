// ============================================================================
// USER SERVICE CONFIGURATION
// ============================================================================

import { Utils } from "@josephboadi/transport-shared";

export interface Config {
  port: number;
  nodeEnv: string;
  databaseUrl: string;
  redisUrl: string;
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
      port: Utils.getEnvNumber("PORT", 3002),
      nodeEnv: Utils.getEnvVar("NODE_ENV", "development"),
      databaseUrl: Utils.getEnvVar("DATABASE_URL"),
      redisUrl: Utils.getEnvVar("REDIS_URL", "redis://localhost:6379"),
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
}

export default ConfigManager;
