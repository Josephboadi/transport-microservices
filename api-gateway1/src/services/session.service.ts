// ============================================================================
// SESSION MANAGEMENT SERVICE
// ============================================================================

import {
  ApiResponse,
  AuthTokens,
  AuthUtils,
  Permission,
  Role,
  SessionData,
  User,
} from "@josephboadi/transport-shared";
import { createClient, RedisClientType } from "redis";
import ConfigManager from "../config";

export class SessionService {
  private static redisClient: RedisClientType;
  private static readonly config = ConfigManager.load();

  // Expose the Redis client for use with connect-redis
  public static getRedisClient(): RedisClientType {
    return SessionService.redisClient;
  }

  public static async initialize(): Promise<void> {
    try {
      SessionService.redisClient = createClient({
        url: SessionService.config.redisUrl,
      });

      SessionService.redisClient.on("error", (error) => {
        console.error("Redis error:", error);
      });

      SessionService.redisClient.on("connect", () => {
        console.log("✅ Redis connected successfully");
      });

      await SessionService.redisClient.connect();
    } catch (error) {
      console.error("❌ Failed to connect to Redis:", error);
      throw error;
    }
  }

  public static async disconnect(): Promise<void> {
    if (SessionService.redisClient) {
      await SessionService.redisClient.disconnect();
    }
  }

  // Create session after successful login
  public static async createSession(
    sessionId: string,
    user: User,
    roles: Role[],
    permissions: Permission[],
    tokens: AuthTokens
  ): Promise<void> {
    try {
      const sessionData: SessionData = {
        userId: user.id,
        email: user.email,
        userType: user.userType,
        roles,
        permissions,
        tokens,
        createdAt: new Date(),
        lastAccessedAt: new Date(),
      };

      const sessionKey = `session:${sessionId}`;
      const userSessionsKey = `user_sessions:${user.id}`;

      // Store session data
      await SessionService.redisClient.setEx(
        sessionKey,
        Math.floor(SessionService.config.session.maxAge / 1000),
        JSON.stringify(sessionData)
      );

      // Add session to user's session list
      await SessionService.redisClient.sAdd(userSessionsKey, sessionId);
      await SessionService.redisClient.expire(
        userSessionsKey,
        Math.floor(SessionService.config.session.maxAge / 1000)
      );
    } catch (error) {
      console.error("Failed to create session:", error);
      throw error;
    }
  }

  // Get session data
  public static async getSession(
    sessionId: string
  ): Promise<SessionData | null> {
    try {
      const sessionKey = `session:${sessionId}`;
      const sessionData = await SessionService.redisClient.get(sessionKey);

      if (!sessionData) {
        return null;
      }

      const session: SessionData = JSON.parse(sessionData);

      // Update last accessed time
      session.lastAccessedAt = new Date();
      await SessionService.redisClient.setEx(
        sessionKey,
        Math.floor(SessionService.config.session.maxAge / 1000),
        JSON.stringify(session)
      );

      return session;
    } catch (error) {
      console.error("Failed to get session:", error);
      return null;
    }
  }

  // Update session tokens
  public static async updateSessionTokens(
    sessionId: string,
    tokens: AuthTokens
  ): Promise<void> {
    try {
      const sessionKey = `session:${sessionId}`;
      const sessionData = await SessionService.redisClient.get(sessionKey);

      if (!sessionData) {
        throw new Error("Session not found");
      }

      const session: SessionData = JSON.parse(sessionData);
      session.tokens = tokens;
      session.lastAccessedAt = new Date();

      await SessionService.redisClient.setEx(
        sessionKey,
        Math.floor(SessionService.config.session.maxAge / 1000),
        JSON.stringify(session)
      );
    } catch (error) {
      console.error("Failed to update session tokens:", error);
      throw error;
    }
  }

  // Delete session (logout)
  public static async deleteSession(sessionId: string): Promise<void> {
    try {
      const sessionKey = `session:${sessionId}`;
      const sessionData = await SessionService.redisClient.get(sessionKey);

      if (sessionData) {
        const session: SessionData = JSON.parse(sessionData);
        const userSessionsKey = `user_sessions:${session.userId}`;

        // Remove session from user's session list
        await SessionService.redisClient.sRem(userSessionsKey, sessionId);

        // Delete session data
        await SessionService.redisClient.del(sessionKey);
      }
    } catch (error) {
      console.error("Failed to delete session:", error);
      throw error;
    }
  }

  // Delete all user sessions
  public static async deleteUserSessions(userId: string): Promise<void> {
    try {
      const userSessionsKey = `user_sessions:${userId}`;
      const sessionIds = await SessionService.redisClient.sMembers(
        userSessionsKey
      );

      // Delete all sessions
      for (const sessionId of sessionIds) {
        const sessionKey = `session:${sessionId}`;
        await SessionService.redisClient.del(sessionKey);
      }

      // Clear user's session list
      await SessionService.redisClient.del(userSessionsKey);
    } catch (error) {
      console.error("Failed to delete user sessions:", error);
      throw error;
    }
  }

  // Validate and refresh tokens if needed
  public static async validateAndRefreshSession(sessionId: string): Promise<{
    session: SessionData | null;
    tokensRefreshed: boolean;
  }> {
    try {
      const session = await SessionService.getSession(sessionId);

      if (!session) {
        return { session: null, tokensRefreshed: false };
      }

      // Check if access token is expired or about to expire
      const tokenPayload = AuthUtils.verifyAccessToken(
        session.tokens.accessToken
      );

      if (!tokenPayload || AuthUtils.shouldRefreshToken(tokenPayload)) {
        // Access token is expired or about to expire, try to refresh
        try {
          const refreshResponse = await fetch(
            `${SessionService.config.services.auth.url}/api/v1/auth/refresh-token`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                refreshToken: session.tokens.refreshToken,
              }),
            }
          );

          if (refreshResponse.ok) {
            const refreshData =
              (await refreshResponse.json()) as ApiResponse<AuthTokens>;

            if (refreshData.success && refreshData.data) {
              const newTokens = refreshData.data;

              // Update session with new tokens
              await SessionService.updateSessionTokens(sessionId, newTokens);
              session.tokens = newTokens;

              return { session, tokensRefreshed: true };
            }
          }
        } catch (error) {
          console.error("Failed to refresh tokens:", error);
        }

        // If refresh failed, delete the session
        await SessionService.deleteSession(sessionId);
        return { session: null, tokensRefreshed: false };
      }

      return { session, tokensRefreshed: false };
    } catch (error) {
      console.error("Failed to validate session:", error);
      return { session: null, tokensRefreshed: false };
    }
  }

  // Get all user sessions
  public static async getUserSessions(userId: string): Promise<SessionData[]> {
    try {
      const userSessionsKey = `user_sessions:${userId}`;
      const sessionIds = await SessionService.redisClient.sMembers(
        userSessionsKey
      );

      const sessions: SessionData[] = [];

      for (const sessionId of sessionIds) {
        const session = await SessionService.getSession(sessionId);
        if (session) {
          sessions.push(session);
        }
      }

      return sessions;
    } catch (error) {
      console.error("Failed to get user sessions:", error);
      return [];
    }
  }

  // Clean up expired sessions
  public static async cleanupExpiredSessions(): Promise<void> {
    try {
      // This would typically be run as a background job
      // For now, we'll rely on Redis TTL to automatically expire sessions
      console.log("Session cleanup completed (handled by Redis TTL)");
    } catch (error) {
      console.error("Failed to cleanup expired sessions:", error);
    }
  }

  // Get session statistics
  public static async getSessionStats(): Promise<{
    totalSessions: number;
    activeUsers: number;
  }> {
    try {
      const sessionPattern = "session:*";
      const sessionKeys = await SessionService.redisClient.keys(sessionPattern);

      const userPattern = "user_sessions:*";
      const userKeys = await SessionService.redisClient.keys(userPattern);

      return {
        totalSessions: sessionKeys.length,
        activeUsers: userKeys.length,
      };
    } catch (error) {
      console.error("Failed to get session stats:", error);
      return {
        totalSessions: 0,
        activeUsers: 0,
      };
    }
  }
}

export default SessionService;
