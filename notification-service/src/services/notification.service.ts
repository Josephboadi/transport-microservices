// ============================================================================
// NOTIFICATION SERVICE
// ============================================================================

import {
  ApiResponse,
  bulkSendNotificationSchema,
  Database,
  markNotificationReadSchema,
  notificationQuerySchema,
  sendNotificationSchema,
} from "@josephboadi/transport-shared";

// External notification providers (real implementations)
import { EmailService } from "./providers/email.service";
import { PushNotificationService } from "./providers/push.service";
import { SMSService } from "./providers/sms.service";

export class NotificationService {
  private prisma = Database.getInstance();
  private emailService: EmailService;
  private smsService: SMSService;
  private pushService: PushNotificationService;

  constructor() {
    this.emailService = new EmailService();
    this.smsService = new SMSService();
    this.pushService = new PushNotificationService();
  }

  // Notification Management
  async sendNotification(data: any, sentBy?: string): Promise<ApiResponse> {
    try {
      const validatedData = sendNotificationSchema.parse(data);

      // Check if user exists
      const user = await this.prisma.user.findUnique({
        where: { id: validatedData.userId },
      });

      if (!user) {
        return {
          success: false,
          error: {
            code: "USER_NOT_FOUND",
            message: "User not found",
          },
        };
      }

      // Create notification record
      const notification = await this.prisma.notification.create({
        data: {
          userId: validatedData.userId,
          type: validatedData.type,
          channel: validatedData.channel,
          title: validatedData.title,
          message: validatedData.message,
          data: validatedData.data || {},
          scheduledFor: validatedData.scheduledFor
            ? new Date(validatedData.scheduledFor)
            : null,
        },
      } as any);

      // Send notification based on channel
      let sent = false;
      const now = new Date();

      if (
        !validatedData.scheduledFor ||
        new Date(validatedData.scheduledFor) <= now
      ) {
        sent = await this.sendNotificationNow(notification, user);
      }

      // Create audit log
      await Database.createAuditLog(
        sentBy || "system",
        "NOTIFICATION_SENT",
        "notification",
        notification.id,
        null,
        { type: validatedData.type, channel: validatedData.channel }
      );

      return {
        success: true,
        data: {
          notification,
          sent,
          scheduled: !sent && !!validatedData.scheduledFor,
        },
      };
    } catch (error: any) {
      console.error("Send notification error:", error);
      return {
        success: false,
        error: {
          code: "SEND_NOTIFICATION_FAILED",
          message: "Failed to send notification",
        },
      };
    }
  }

  async sendBulkNotification(data: any, sentBy?: string): Promise<ApiResponse> {
    try {
      const validatedData = bulkSendNotificationSchema.parse(data);

      // Check if users exist
      const users = await this.prisma.user.findMany({
        where: {
          id: { in: validatedData.userIds },
        },
      });

      if (users.length !== validatedData.userIds.length) {
        return {
          success: false,
          error: {
            code: "SOME_USERS_NOT_FOUND",
            message: "Some users were not found",
          },
        };
      }

      // Create notification records for all users
      const notifications = await Promise.all(
        validatedData.userIds.map((userId) =>
          this.prisma.notification.create({
            data: {
              userId,
              type: validatedData.type,
              channel: validatedData.channel,
              title: validatedData.title,
              message: validatedData.message,
              data: validatedData.data || {},
            },
          })
        )
      );

      // Send notifications
      const results = await Promise.allSettled(
        notifications.map((notification) => {
          const user = users.find((u) => u.id === notification.userId);
          return this.sendNotificationNow(notification, user!);
        })
      );

      const sent = results.filter(
        (r) => r.status === "fulfilled" && r.value
      ).length;
      const failed = results.length - sent;

      // Create audit log
      await Database.createAuditLog(
        sentBy || "system",
        "BULK_NOTIFICATION_SENT",
        "notification",
        null,
        null,
        {
          userCount: validatedData.userIds.length,
          sent,
          failed,
          type: validatedData.type,
          channel: validatedData.channel,
        }
      );

      return {
        success: true,
        data: {
          notifications,
          sent,
          failed,
          total: notifications.length,
        },
      };
    } catch (error: any) {
      console.error("Send bulk notification error:", error);
      return {
        success: false,
        error: {
          code: "SEND_BULK_NOTIFICATION_FAILED",
          message: "Failed to send bulk notification",
        },
      };
    }
  }

  async getNotifications(
    page: number = 1,
    limit: number = 20,
    filters?: any
  ): Promise<ApiResponse> {
    try {
      const validatedFilters = notificationQuerySchema.parse(filters || {});
      const { skip, take } = Database.getPaginationParams(page, limit);

      // Build where clause
      const where: any = {};

      if (validatedFilters.userId) {
        where.userId = validatedFilters.userId;
      }

      if (validatedFilters.type) {
        where.type = validatedFilters.type;
      }

      if (validatedFilters.isRead !== undefined) {
        where.isRead = validatedFilters.isRead;
      }

      if (validatedFilters.dateFrom) {
        where.createdAt = {
          ...where.createdAt,
          gte: new Date(validatedFilters.dateFrom),
        };
      }

      if (validatedFilters.dateTo) {
        where.createdAt = {
          ...where.createdAt,
          lte: new Date(validatedFilters.dateTo),
        };
      }

      const [notifications, total] = await Promise.all([
        this.prisma.notification.findMany({
          where,
          skip,
          take,
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        }),
        this.prisma.notification.count({ where }),
      ]);

      return {
        success: true,
        data: {
          notifications,
          meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            hasNext: page < Math.ceil(total / limit),
            hasPrev: page > 1,
          },
        },
      };
    } catch (error: any) {
      console.error("Get notifications error:", error);
      return {
        success: false,
        error: {
          code: "GET_NOTIFICATIONS_FAILED",
          message: "Failed to get notifications",
        },
      };
    }
  }

  async getNotificationById(id: string): Promise<ApiResponse> {
    try {
      const notification = await this.prisma.notification.findUnique({
        where: { id },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phoneNumber: true,
            },
          },
        },
      });

      if (!notification) {
        return {
          success: false,
          error: {
            code: "NOTIFICATION_NOT_FOUND",
            message: "Notification not found",
          },
        };
      }

      return {
        success: true,
        data: notification,
      };
    } catch (error: any) {
      console.error("Get notification error:", error);
      return {
        success: false,
        error: {
          code: "GET_NOTIFICATION_FAILED",
          message: "Failed to get notification",
        },
      };
    }
  }

  async markNotificationsAsRead(
    notificationIds: string[],
    userId: string
  ): Promise<ApiResponse> {
    try {
      const validatedData = markNotificationReadSchema.parse({
        notificationIds,
      });

      // Update notifications
      const result = await this.prisma.notification.updateMany({
        where: {
          id: { in: validatedData.notificationIds },
          userId, // Ensure user can only mark their own notifications
        },
        data: {
          isRead: true,
          readAt: new Date(),
        },
      });

      // Create audit log
      await Database.createAuditLog(
        userId,
        "NOTIFICATIONS_MARKED_READ",
        "notification",
        null,
        null,
        { notificationIds: validatedData.notificationIds }
      );

      return {
        success: true,
        data: {
          updatedCount: result.count,
        },
      };
    } catch (error: any) {
      console.error("Mark notifications as read error:", error);
      return {
        success: false,
        error: {
          code: "MARK_NOTIFICATIONS_READ_FAILED",
          message: "Failed to mark notifications as read",
        },
      };
    }
  }

  async getUserNotifications(
    userId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<ApiResponse> {
    try {
      const { skip, take } = Database.getPaginationParams(page, limit);

      const [notifications, total] = await Promise.all([
        this.prisma.notification.findMany({
          where: { userId },
          skip,
          take,
          orderBy: {
            createdAt: "desc",
          },
        }),
        this.prisma.notification.count({ where: { userId } }),
      ]);

      return {
        success: true,
        data: {
          notifications,
          meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            hasNext: page < Math.ceil(total / limit),
            hasPrev: page > 1,
          },
        },
      };
    } catch (error: any) {
      console.error("Get user notifications error:", error);
      return {
        success: false,
        error: {
          code: "GET_USER_NOTIFICATIONS_FAILED",
          message: "Failed to get user notifications",
        },
      };
    }
  }

  // Notification Templates
  async sendTripAssignedNotification(
    tripId: string,
    driverId: string
  ): Promise<ApiResponse> {
    try {
      const trip = await this.prisma.trip.findUnique({
        where: { id: tripId },
        include: {
          route: {
            select: {
              routeName: true,
              routeCode: true,
            },
          },
          driver: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                  phoneNumber: true,
                },
              },
            },
          },
        },
      });

      if (!trip || !trip.driver) {
        return {
          success: false,
          error: {
            code: "TRIP_OR_DRIVER_NOT_FOUND",
            message: "Trip or driver not found",
          },
        };
      }

      const notificationData = {
        userId: trip.driver.userId,
        type: "TRIP_ASSIGNED",
        channel: "IN_APP",
        title: "New Trip Assigned",
        message: `You have been assigned to trip ${trip.tripCode} on route ${trip.route.routeName}`,
        data: {
          tripId: trip.id,
          tripCode: trip.tripCode,
          routeName: trip.route.routeName,
          scheduledDate: trip.scheduledDate,
          departureTime: trip.departureTime,
        },
      };

      return await this.sendNotification(notificationData, "system");
    } catch (error: any) {
      console.error("Send trip assigned notification error:", error);
      return {
        success: false,
        error: {
          code: "SEND_TRIP_ASSIGNED_NOTIFICATION_FAILED",
          message: "Failed to send trip assigned notification",
        },
      };
    }
  }

  async sendBookingConfirmedNotification(
    bookingId: string
  ): Promise<ApiResponse> {
    try {
      const booking = await this.prisma.booking.findUnique({
        where: { id: bookingId },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phoneNumber: true,
            },
          },
          trip: {
            include: {
              route: {
                select: {
                  routeName: true,
                  routeCode: true,
                },
              },
            },
          },
          pickupLocation: {
            select: {
              name: true,
              address: true,
            },
          },
          dropoffLocation: {
            select: {
              name: true,
              address: true,
            },
          },
        },
      });

      if (!booking) {
        return {
          success: false,
          error: {
            code: "BOOKING_NOT_FOUND",
            message: "Booking not found",
          },
        };
      }

      // Send in-app notification
      const inAppNotification = await this.sendNotification(
        {
          userId: booking.userId,
          type: "BOOKING_CONFIRMED",
          channel: "IN_APP",
          title: "Booking Confirmed",
          message: `Your booking for trip ${booking.trip.tripCode} has been confirmed`,
          data: {
            bookingId: booking.id,
            tripCode: booking.trip.tripCode,
            routeName: booking.trip.route.routeName,
            pickupLocation: booking.pickupLocation.name,
            dropoffLocation: booking.dropoffLocation.name,
            verificationCode: booking.verificationCode,
          },
        },
        "system"
      );

      // Send email notification
      await this.emailService.sendEmail({
        to: booking.user.email,
        subject: "Booking Confirmed",
        message: `Your booking for trip ${booking.trip.tripCode} has been confirmed. Verification code: ${booking.verificationCode}`,
        template: "booking-confirmed",
        data: {
          firstName: booking.user.firstName,
          tripCode: booking.trip.tripCode,
          routeName: booking.trip.route.routeName,
          pickupLocation: booking.pickupLocation.name,
          dropoffLocation: booking.dropoffLocation.name,
          verificationCode: booking.verificationCode,
        },
      });

      return inAppNotification;
    } catch (error: any) {
      console.error("Send booking confirmed notification error:", error);
      return {
        success: false,
        error: {
          code: "SEND_BOOKING_CONFIRMED_NOTIFICATION_FAILED",
          message: "Failed to send booking confirmed notification",
        },
      };
    }
  }

  // Helper methods
  private async sendNotificationNow(
    notification: any,
    user: any
  ): Promise<boolean> {
    try {
      let sent = false;

      switch (notification.channel) {
        case "EMAIL":
          if (user.email) {
            sent = await this.emailService.sendEmail({
              to: user.email,
              subject: notification.title,
              message: notification.message,
              template: "default",
              data: notification.data,
            });
          }
          break;

        case "SMS":
          if (user.phoneNumber) {
            sent = await this.smsService.sendSMS({
              to: user.phoneNumber,
              message: notification.message,
            });
          }
          break;

        case "PUSH":
          sent = await this.pushService.sendPushNotification({
            userId: user.id,
            title: notification.title,
            message: notification.message,
            data: notification.data,
          });
          break;

        case "IN_APP":
          // In-app notifications are stored in the database
          sent = true;
          break;

        default:
          console.warn(`Unknown notification channel: ${notification.channel}`);
          return false;
      }

      // Update notification status
      await this.prisma.notification.update({
        where: { id: notification.id },
        data: {
          sentAt: sent ? new Date() : null,
          failedAt: sent ? null : new Date(),
          errorMessage: sent ? null : "Failed to send notification",
        },
      });

      return sent;
    } catch (error) {
      console.error("Send notification now error:", error);

      // Update notification with error
      await this.prisma.notification.update({
        where: { id: notification.id },
        data: {
          failedAt: new Date(),
          errorMessage:
            error instanceof Error ? error.message : "Unknown error",
        },
      });

      return false;
    }
  }

  // Device Token Management
  async registerDeviceToken(
    userId: string,
    token: string,
    platform: "ios" | "android" | "web"
  ): Promise<ApiResponse> {
    try {
      // Check if user exists
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        return {
          success: false,
          error: {
            code: "USER_NOT_FOUND",
            message: "User not found",
          },
        };
      }

      // Upsert device token
      const deviceToken = await this.prisma.deviceToken.upsert({
        where: {
          userId_token: {
            userId,
            token,
          },
        },
        update: {
          platform,
          lastUsedAt: new Date(),
        },
        create: {
          userId,
          token,
          platform,
          lastUsedAt: new Date(),
        },
      });

      // Create audit log
      await Database.createAuditLog(
        userId,
        "DEVICE_TOKEN_REGISTERED",
        "device_token",
        deviceToken.id,
        null,
        { platform }
      );

      return {
        success: true,
        data: deviceToken,
      };
    } catch (error: any) {
      console.error("Register device token error:", error);
      return {
        success: false,
        error: {
          code: "REGISTER_DEVICE_TOKEN_FAILED",
          message: "Failed to register device token",
        },
      };
    }
  }

  async unregisterDeviceToken(
    userId: string,
    token: string
  ): Promise<ApiResponse> {
    try {
      const result = await this.prisma.deviceToken.deleteMany({
        where: {
          userId,
          token,
        },
      });

      // Create audit log
      await Database.createAuditLog(
        userId,
        "DEVICE_TOKEN_UNREGISTERED",
        "device_token",
        null,
        null,
        { deletedCount: result.count }
      );

      return {
        success: true,
        data: { deletedCount: result.count },
      };
    } catch (error: any) {
      console.error("Unregister device token error:", error);
      return {
        success: false,
        error: {
          code: "UNREGISTER_DEVICE_TOKEN_FAILED",
          message: "Failed to unregister device token",
        },
      };
    }
  }

  async getUserDeviceTokens(userId: string): Promise<any[]> {
    try {
      return await this.prisma.deviceToken.findMany({
        where: { userId },
        select: {
          token: true,
          platform: true,
          lastUsedAt: true,
        },
        orderBy: {
          lastUsedAt: "desc",
        },
      });
    } catch (error) {
      console.error("Get user device tokens error:", error);
      return [];
    }
  }

  // Statistics
  async getNotificationStats(): Promise<ApiResponse> {
    try {
      const [
        totalNotifications,
        sentNotifications,
        failedNotifications,
        readNotifications,
        unreadNotifications,
        totalDeviceTokens,
        activeDeviceTokens,
      ] = await Promise.all([
        this.prisma.notification.count(),
        this.prisma.notification.count({ where: { sentAt: { not: null } } }),
        this.prisma.notification.count({ where: { failedAt: { not: null } } }),
        this.prisma.notification.count({ where: { isRead: true } }),
        this.prisma.notification.count({ where: { isRead: false } }),
        this.prisma.deviceToken.count(),
        this.prisma.deviceToken.count({
          where: {
            lastUsedAt: {
              gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
            },
          },
        }),
      ]);

      return {
        success: true,
        data: {
          totalNotifications,
          sentNotifications,
          failedNotifications,
          readNotifications,
          unreadNotifications,
          totalDeviceTokens,
          activeDeviceTokens,
        },
      };
    } catch (error: any) {
      console.error("Get notification stats error:", error);
      return {
        success: false,
        error: {
          code: "GET_NOTIFICATION_STATS_FAILED",
          message: "Failed to get notification statistics",
        },
      };
    }
  }
}

export default NotificationService;
