// ============================================================================
// NOTIFICATION ROUTES
// ============================================================================

import {
  bulkSendNotificationSchema,
  markNotificationReadSchema,
  notificationQuerySchema,
  sendNotificationSchema,
} from "@josephboadi/transport-shared";
import { Router } from "express";
import NotificationController from "../controllers/notification.controller";
import {
  validateQuery,
  validateRequest,
} from "../middleware/validation.middleware";

const router = Router();
const notificationController = new NotificationController();

// Notification Management Routes
router.post(
  "/notifications",
  validateRequest(sendNotificationSchema),
  notificationController.sendNotification
);
router.post(
  "/notifications/bulk",
  validateRequest(bulkSendNotificationSchema),
  notificationController.sendBulkNotification
);
router.get(
  "/notifications",
  validateQuery(notificationQuerySchema),
  notificationController.getNotifications
);
router.put(
  "/notifications/mark-read",
  validateRequest(markNotificationReadSchema),
  notificationController.markNotificationsAsRead
);

// Statistics Routes
router.get("/notifications/stats", notificationController.getNotificationStats);

// User-specific Routes
router.get(
  "/users/:userId/notifications",
  notificationController.getUserNotifications
);

// Template-based Notification Routes
router.post(
  "/notifications/trip-assigned",
  notificationController.sendTripAssignedNotification
);
router.post(
  "/notifications/booking-confirmed",
  notificationController.sendBookingConfirmedNotification
);

// Device Token Management Routes
router.post(
  "/device-tokens/register",
  notificationController.registerDeviceToken
);
router.delete(
  "/device-tokens/unregister",
  notificationController.unregisterDeviceToken
);
router.get(
  "/users/:userId/device-tokens",
  notificationController.getUserDeviceTokens
);

// This should be last to avoid conflicts with other routes
router.get("/notifications/:id", notificationController.getNotificationById);

export default router;
