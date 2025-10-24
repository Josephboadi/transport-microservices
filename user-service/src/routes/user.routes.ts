// ============================================================================
// USER ROUTES
// ============================================================================

import {
  updateUserProfileSchema,
  updateUserStatusSchema,
  userQuerySchema,
} from "@josephboadi/transport-shared";
import { Router } from "express";
import { UserController } from "../controllers/user.controller";
import { rateLimiter } from "../middleware/rate-limit.middleware";
import { validateRequest } from "../middleware/validation.middleware";

const router = Router();

// Public routes (with authentication)
router.get(
  "/me",
  rateLimiter({ max: 50, windowMs: 15 * 60 * 1000 }),
  UserController.getCurrentUser
);

router.put(
  "/me",
  rateLimiter({ max: 20, windowMs: 15 * 60 * 1000 }),
  validateRequest(updateUserProfileSchema),
  UserController.updateUserProfile
);

// Admin routes
router.get(
  "/",
  rateLimiter({ max: 30, windowMs: 15 * 60 * 1000 }),
  validateRequest(userQuerySchema.partial()),
  UserController.getUsers
);

router.get(
  "/stats",
  rateLimiter({ max: 10, windowMs: 15 * 60 * 1000 }),
  UserController.getUserStats
);

router.get(
  "/:userId",
  rateLimiter({ max: 50, windowMs: 15 * 60 * 1000 }),
  UserController.getUserById
);

router.put(
  "/:userId/status",
  rateLimiter({ max: 20, windowMs: 15 * 60 * 1000 }),
  validateRequest(updateUserStatusSchema),
  UserController.updateUserStatus
);

router.delete(
  "/:userId",
  rateLimiter({ max: 10, windowMs: 15 * 60 * 1000 }),
  UserController.deleteUser
);

router.post(
  "/:userId/reset-password",
  rateLimiter({ max: 5, windowMs: 15 * 60 * 1000 }),
  UserController.resetUserPassword
);

export default router;
