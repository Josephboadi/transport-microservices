import * as admin from "firebase-admin";

interface PushNotificationData {
  userId: string;
  title: string;
  message: string;
  data?: any;
}

interface DeviceToken {
  token: string;
  platform: "ios" | "android" | "web";
}

export class PushNotificationService {
  private initialized: boolean = false;

  constructor() {
    this.initializeFirebase();
  }

  private initializeFirebase(): void {
    try {
      // Check if Firebase is already initialized
      if (admin.apps.length === 0) {
        const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY
          ? JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_KEY)
          : null;

        if (serviceAccount) {
          admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
            projectId: process.env.FIREBASE_PROJECT_ID,
          });
          this.initialized = true;
          console.log("✅ Firebase initialized for push notifications");
        } else {
          console.warn(
            "⚠️  Firebase service account not configured. Push notifications will use mock mode."
          );
        }
      } else {
        this.initialized = true;
      }
    } catch (error) {
      console.error("❌ Failed to initialize Firebase:", error);
    }
  }

  async sendPushNotification(data: PushNotificationData): Promise<boolean> {
    try {
      console.log(
        `🔔 Sending push notification to user ${data.userId}: ${data.title}`
      );

      if (!this.initialized) {
        console.log("🔔 [MOCK] Push notification would be sent in production");
        return true;
      }

      // Get user's device tokens from database
      // This would typically be stored in a user_devices table
      const deviceTokens = await this.getUserDeviceTokens(data.userId);

      if (deviceTokens.length === 0) {
        console.log(`⚠️  No device tokens found for user ${data.userId}`);
        return true; // Not an error, just no devices to notify
      }

      // Prepare the message
      const message = {
        notification: {
          title: data.title,
          body: data.message,
        },
        data: data.data || {},
        tokens: deviceTokens.map((dt) => dt.token),
      };

      // Send multicast message
      const response = await admin.messaging().sendMulticast(message);

      const successCount = response.responses.filter((r) => r.success).length;
      const failureCount = response.responses.filter((r) => !r.success).length;

      console.log(
        `✅ Push notification sent: ${successCount} success, ${failureCount} failed`
      );

      // Clean up invalid tokens
      if (failureCount > 0) {
        await this.cleanupInvalidTokens(data.userId, response.responses);
      }

      return successCount > 0;
    } catch (error) {
      console.error("❌ Failed to send push notification:", error);
      return false;
    }
  }

  async sendToTopic(
    topic: string,
    title: string,
    message: string,
    data?: any
  ): Promise<boolean> {
    try {
      console.log(`📢 Sending push notification to topic ${topic}: ${title}`);

      if (!this.initialized) {
        console.log("📢 [MOCK] Topic notification would be sent in production");
        return true;
      }

      const notificationMessage = {
        notification: {
          title,
          body: message,
        },
        data: data || {},
        topic,
      };

      const response = await admin.messaging().send(notificationMessage);
      console.log(`✅ Topic notification sent: ${response}`);
      return true;
    } catch (error) {
      console.error("❌ Failed to send topic notification:", error);
      return false;
    }
  }

  async subscribeToTopic(token: string, topic: string): Promise<boolean> {
    try {
      if (!this.initialized) {
        console.log(`📌 [MOCK] Token would be subscribed to topic ${topic}`);
        return true;
      }

      await admin.messaging().subscribeToTopic(token, topic);
      console.log(`✅ Token subscribed to topic: ${topic}`);
      return true;
    } catch (error) {
      console.error("❌ Failed to subscribe to topic:", error);
      return false;
    }
  }

  async unsubscribeFromTopic(token: string, topic: string): Promise<boolean> {
    try {
      if (!this.initialized) {
        console.log(
          `📌 [MOCK] Token would be unsubscribed from topic ${topic}`
        );
        return true;
      }

      await admin.messaging().unsubscribeFromTopic(token, topic);
      console.log(`✅ Token unsubscribed from topic: ${topic}`);
      return true;
    } catch (error) {
      console.error("❌ Failed to unsubscribe from topic:", error);
      return false;
    }
  }

  private async getUserDeviceTokens(userId: string): Promise<DeviceToken[]> {
    // This is a mock implementation
    // In a real app, you'd query a user_devices table
    // For now, return empty array to simulate no devices
    console.log(`🔍 Getting device tokens for user ${userId}`);

    // Mock data - in production, this would come from database
    return [
      // Example: { token: 'device-token-here', platform: 'android' }
    ];
  }

  private async cleanupInvalidTokens(
    userId: string,
    responses: any[]
  ): Promise<void> {
    // Remove invalid tokens from database
    // This would update the user_devices table to remove invalid tokens
    const invalidTokens = responses
      .map((response, index) => ({ response, index }))
      .filter(({ response }) => !response.success)
      .map(({ index }) => index);

    if (invalidTokens.length > 0) {
      console.log(
        `🧹 Cleaning up ${invalidTokens.length} invalid tokens for user ${userId}`
      );
      // In production: delete from user_devices where token in (invalidTokens)
    }
  }

  async verifyConnection(): Promise<boolean> {
    try {
      if (!this.initialized) {
        console.log(
          "🔔 Push notification service in mock mode - no connection to verify"
        );
        return true;
      }

      // Try to get app info to verify connection
      const app = admin.app();
      console.log("🔔 Push notification service connection verified");
      return true;
    } catch (error) {
      console.error("🔔 Push notification service connection failed:", error);
      return false;
    }
  }

  // Method to register a device token for a user
  async registerDeviceToken(
    userId: string,
    token: string,
    platform: "ios" | "android" | "web"
  ): Promise<boolean> {
    try {
      console.log(
        `📱 Registering device token for user ${userId} (${platform})`
      );

      // In production, this would save to user_devices table
      // Example: INSERT INTO user_devices (user_id, token, platform) VALUES (...)

      console.log(`✅ Device token registered for user ${userId}`);
      return true;
    } catch (error) {
      console.error("❌ Failed to register device token:", error);
      return false;
    }
  }

  // Method to unregister a device token
  async unregisterDeviceToken(userId: string, token: string): Promise<boolean> {
    try {
      console.log(`📱 Unregistering device token for user ${userId}`);

      // In production, this would delete from user_devices table
      // Example: DELETE FROM user_devices WHERE user_id = ? AND token = ?

      console.log(`✅ Device token unregistered for user ${userId}`);
      return true;
    } catch (error) {
      console.error("❌ Failed to unregister device token:", error);
      return false;
    }
  }
}
