// ============================================================================
// NOTIFICATION CONTROLLER
// ============================================================================

import { ApiResponse } from "@josephboadi/transport-shared";
import { Request, Response } from "express";
import NotificationService from "../services/notification.service";

export class NotificationController {
  private notificationService: NotificationService;

  constructor() {
    this.notificationService = new NotificationService();
  }

  // Notification Management
  sendNotification = async (req: Request, res: Response): Promise<void> => {
    try {
      const sentBy = req.headers["x-user-id"] as string;

      const result = await this.notificationService.sendNotification(
        req.body,
        sentBy
      );

      if (result.success) {
        res.status(201).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Send notification controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "SEND_NOTIFICATION_FAILED",
          message: "Failed to send notification",
        },
      };
      res.status(500).json(response);
    }
  };

  sendBulkNotification = async (req: Request, res: Response): Promise<void> => {
    try {
      const sentBy = req.headers["x-user-id"] as string;

      const result = await this.notificationService.sendBulkNotification(
        req.body,
        sentBy
      );

      if (result.success) {
        res.status(201).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Send bulk notification controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "SEND_BULK_NOTIFICATION_FAILED",
          message: "Failed to send bulk notification",
        },
      };
      res.status(500).json(response);
    }
  };

  getNotifications = async (req: Request, res: Response): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const filters = {
        userId: req.query.userId as string,
        type: req.query.type as string,
        isRead:
          req.query.isRead === "true"
            ? true
            : req.query.isRead === "false"
            ? false
            : undefined,
        dateFrom: req.query.dateFrom as string,
        dateTo: req.query.dateTo as string,
      };

      const result = await this.notificationService.getNotifications(
        page,
        limit,
        filters
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get notifications controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_NOTIFICATIONS_FAILED",
          message: "Failed to get notifications",
        },
      };
      res.status(500).json(response);
    }
  };

  getNotificationById = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.notificationService.getNotificationById(
        req.params.id
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get notification controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_NOTIFICATION_FAILED",
          message: "Failed to get notification",
        },
      };
      res.status(500).json(response);
    }
  };

  markNotificationsAsRead = async (
    req: Request,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.headers["x-user-id"] as string;

      if (!userId) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "USER_ID_REQUIRED",
            message: "User ID is required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result = await this.notificationService.markNotificationsAsRead(
        req.body.notificationIds,
        userId
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Mark notifications as read controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "MARK_NOTIFICATIONS_READ_FAILED",
          message: "Failed to mark notifications as read",
        },
      };
      res.status(500).json(response);
    }
  };

  // User-specific notifications
  getUserNotifications = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.params.userId;
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      if (!userId) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "USER_ID_REQUIRED",
            message: "User ID is required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result = await this.notificationService.getUserNotifications(
        userId,
        page,
        limit
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get user notifications controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_USER_NOTIFICATIONS_FAILED",
          message: "Failed to get user notifications",
        },
      };
      res.status(500).json(response);
    }
  };

  // Template-based notifications
  sendTripAssignedNotification = async (
    req: Request,
    res: Response
  ): Promise<void> => {
    try {
      const { tripId, driverId } = req.body;

      if (!tripId || !driverId) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Trip ID and Driver ID are required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result =
        await this.notificationService.sendTripAssignedNotification(
          tripId,
          driverId
        );

      if (result.success) {
        res.status(201).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Send trip assigned notification controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "SEND_TRIP_ASSIGNED_NOTIFICATION_FAILED",
          message: "Failed to send trip assigned notification",
        },
      };
      res.status(500).json(response);
    }
  };

  sendBookingConfirmedNotification = async (
    req: Request,
    res: Response
  ): Promise<void> => {
    try {
      const { bookingId } = req.body;

      if (!bookingId) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Booking ID is required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result =
        await this.notificationService.sendBookingConfirmedNotification(
          bookingId
        );

      if (result.success) {
        res.status(201).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error(
        "Send booking confirmed notification controller error:",
        error
      );
      const response: ApiResponse = {
        success: false,
        error: {
          code: "SEND_BOOKING_CONFIRMED_NOTIFICATION_FAILED",
          message: "Failed to send booking confirmed notification",
        },
      };
      res.status(500).json(response);
    }
  };

  // Device Token Management
  registerDeviceToken = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.headers["x-user-id"] as string;
      const { token, platform } = req.body;

      if (!userId || !token || !platform) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "User ID, token, and platform are required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result = await this.notificationService.registerDeviceToken(
        userId,
        token,
        platform
      );

      if (result.success) {
        res.status(201).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Register device token controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "REGISTER_DEVICE_TOKEN_FAILED",
          message: "Failed to register device token",
        },
      };
      res.status(500).json(response);
    }
  };

  unregisterDeviceToken = async (
    req: Request,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.headers["x-user-id"] as string;
      const { token } = req.body;

      if (!userId || !token) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "User ID and token are required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result = await this.notificationService.unregisterDeviceToken(
        userId,
        token
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Unregister device token controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "UNREGISTER_DEVICE_TOKEN_FAILED",
          message: "Failed to unregister device token",
        },
      };
      res.status(500).json(response);
    }
  };

  getUserDeviceTokens = async (req: Request, res: Response): Promise<void> => {
    try {
      const userId = req.params.userId;

      if (!userId) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "USER_ID_REQUIRED",
            message: "User ID is required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result = await this.notificationService.getUserDeviceTokens(userId);

      const response: ApiResponse = {
        success: true,
        data: result,
      };
      res.status(200).json(response);
    } catch (error: any) {
      console.error("Get user device tokens controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_USER_DEVICE_TOKENS_FAILED",
          message: "Failed to get user device tokens",
        },
      };
      res.status(500).json(response);
    }
  };

  // Statistics
  getNotificationStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.notificationService.getNotificationStats();

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get notification stats controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_NOTIFICATION_STATS_FAILED",
          message: "Failed to get notification statistics",
        },
      };
      res.status(500).json(response);
    }
  };

  // Helper method to get status code from error code
  private getStatusCodeFromError(errorCode?: string): number {
    switch (errorCode) {
      case "USER_ID_REQUIRED":
      case "VALIDATION_ERROR":
        return 400;
      case "USER_NOT_FOUND":
      case "NOTIFICATION_NOT_FOUND":
      case "BOOKING_NOT_FOUND":
      case "TRIP_OR_DRIVER_NOT_FOUND":
        return 404;
      case "REGISTER_DEVICE_TOKEN_FAILED":
      case "UNREGISTER_DEVICE_TOKEN_FAILED":
      case "GET_USER_DEVICE_TOKENS_FAILED":
        return 400;
      case "UNAUTHORIZED":
        return 401;
      case "SOME_USERS_NOT_FOUND":
        return 409;
      default:
        return 500;
    }
  }
}

export default NotificationController;
