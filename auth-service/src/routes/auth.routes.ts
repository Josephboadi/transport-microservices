// ============================================================================
// AUTHENTICATION ROUTES
// ============================================================================

import {
  changePasswordSchema,
  loginSchema,
  refreshTokenSchema,
  registerUserSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  verifyPhoneSchema,
} from "@josephboadi/transport-shared";
import { Router } from "express";
import { z } from "zod";
import { AuthController } from "../controllers/auth.controller";
import { rateLimiter } from "../middleware/rate-limit.middleware";
import { validateRequest } from "../middleware/validation.middleware";

// Define forgot password schema locally for now
const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

const router = Router();

// Public routes (no authentication required)
router.post(
  "/register",
  rateLimiter({ max: 5, windowMs: 15 * 60 * 1000 }), // 5 requests per 15 minutes
  validateRequest(registerUserSchema),
  AuthController.register
);

router.post(
  "/login",
  rateLimiter({ max: 10, windowMs: 15 * 60 * 1000 }), // 10 requests per 15 minutes
  validateRequest(loginSchema),
  AuthController.login
);

router.post(
  "/refresh-token",
  rateLimiter({ max: 20, windowMs: 15 * 60 * 1000 }), // 20 requests per 15 minutes
  validateRequest(refreshTokenSchema),
  AuthController.refreshToken
);

router.post(
  "/forgot-password",
  rateLimiter({ max: 3, windowMs: 15 * 60 * 1000 }), // 3 requests per 15 minutes
  validateRequest(forgotPasswordSchema),
  AuthController.forgotPassword
);

router.post(
  "/reset-password",
  rateLimiter({ max: 3, windowMs: 15 * 60 * 1000 }), // 3 requests per 15 minutes
  validateRequest(resetPasswordSchema),
  AuthController.resetPassword
);

router.post(
  "/verify-email",
  rateLimiter({ max: 10, windowMs: 15 * 60 * 1000 }), // 10 requests per 15 minutes
  validateRequest(verifyEmailSchema),
  AuthController.verifyEmail
);

router.post(
  "/verify-phone",
  rateLimiter({ max: 10, windowMs: 15 * 60 * 1000 }), // 10 requests per 15 minutes
  validateRequest(verifyPhoneSchema),
  AuthController.verifyPhone
);

// Protected routes (authentication required)
router.post(
  "/change-password",
  rateLimiter({ max: 5, windowMs: 15 * 60 * 1000 }), // 5 requests per 15 minutes
  validateRequest(changePasswordSchema),
  AuthController.changePassword
);

router.post(
  "/logout",
  rateLimiter({ max: 20, windowMs: 15 * 60 * 1000 }), // 20 requests per 15 minutes
  AuthController.logout
);

export default router;
