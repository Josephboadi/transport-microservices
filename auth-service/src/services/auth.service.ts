// ============================================================================
// AUTHENTICATION SERVICE
// ============================================================================

import {
  AuthTokens,
  AuthUtils,
  Database,
  ServiceResponse,
  User,
  Utils,
  changePasswordSchema,
  loginSchema,
  refreshTokenSchema,
  registerUserSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  verifyPhoneSchema,
} from "@josephboadi/transport-shared";
import { z } from "zod";

// Define forgot password schema locally for now
const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export class AuthService {
  // User registration
  public static async register(
    userData: any
  ): Promise<ServiceResponse<{ user: User; tokens: AuthTokens }>> {
    try {
      console.log(
        "USER DATA==========================================, ",
        userData
      );
      // Validate input
      const validatedData = registerUserSchema.parse(userData);

      const prisma = Database.getInstance();

      // Check if user already exists
      const existingUser = await prisma.user.findFirst({
        where: {
          OR: [
            { email: validatedData.email },
            ...(validatedData.phoneNumber
              ? [{ phoneNumber: validatedData.phoneNumber }]
              : []),
          ],
        },
      });

      if (existingUser) {
        return {
          success: false,
          error: {
            code: "USER_ALREADY_EXISTS",
            message: "User with this email or phone number already exists",
            statusCode: 409,
          },
        };
      }

      // Hash password
      const passwordHash = await Utils.hashPassword(validatedData.password);

      // Create user
      const user: any = await prisma.user.create({
        data: {
          email: validatedData.email,
          phoneNumber: validatedData.phoneNumber,
          passwordHash,
          firstName: validatedData.firstName,
          lastName: validatedData.lastName,
          userType: validatedData.userType,
          dateOfBirth: validatedData.dateOfBirth
            ? new Date(validatedData.dateOfBirth)
            : null,
        },
      });

      // If user type is DRIVER, create driver record
      if (validatedData.userType === "DRIVER") {
        if (
          !(validatedData as any).licenseNumber ||
          !(validatedData as any).licenseExpiryDate ||
          !(validatedData as any).emergencyContactName ||
          !(validatedData as any).emergencyContactPhone
        ) {
          return {
            success: false,
            error: {
              code: "MISSING_DRIVER_INFO",
              message:
                "License number, expiry date, emergency contact name and phone are required for drivers",
              statusCode: 400,
            },
          };
        }

        // Call driver service via HTTP to avoid circular dependencies
        const axios = require("axios");
        try {
          const driverResponse = await axios.post(
            `${
              process.env.DRIVER_SERVICE_URL || "http://localhost:3004"
            }/api/v1/drivers`,
            {
              userId: user.id,
              licenseNumber: (validatedData as any).licenseNumber,
              licenseExpiryDate: (validatedData as any).licenseExpiryDate,
              emergencyContactName: (validatedData as any).emergencyContactName,
              emergencyContactPhone: (validatedData as any)
                .emergencyContactPhone,
            },
            {
              headers: {
                "Content-Type": "application/json",
                "x-user-id": user.id, // Pass the user ID for audit logging
              },
            }
          );

          if (driverResponse.status !== 201) {
            return {
              success: false,
              error: {
                code: "DRIVER_CREATION_FAILED",
                message: "Failed to create driver record",
                statusCode: 500,
              },
            };
          }

          // License document upload removed - drivers will upload via mobile app after registration
        } catch (error: any) {
          console.error("Driver creation error:", error);
          return {
            success: false,
            error: {
              code: "DRIVER_CREATION_FAILED",
              message: "Failed to create driver record",
              statusCode: 500,
            },
          };
        }
      }

      console.log(
        "USER CREATED=========================================, ",
        user
      );

      // Assign default role based on user type
      let defaultRoleName = "PASSENGER";
      if (validatedData.userType === "DRIVER") {
        defaultRoleName = "DRIVER";
      } else if (validatedData.userType === "ADMIN") {
        defaultRoleName = "ADMIN";
      }

      const defaultRole = await prisma.role.findFirst({
        where: { name: defaultRoleName },
      });

      // console.log(
      //   "ROLE CREATED=========================================, ",
      //   defaultRole
      // );

      if (defaultRole) {
        await prisma.userRole.create({
          data: {
            userId: user.id,
            roleId: defaultRole.id,
            assignedBy: user.id, // Self-assignment for default role
          },
        });
      }

      // Get user roles and permissions
      const userRoles = await prisma.userRole.findMany({
        where: { userId: user.id, isActive: true },
        include: {
          role: {
            include: {
              rolePermissions: {
                include: { permission: true },
              },
            },
          },
        },
      });

      // console.log(
      //   "USER ROLES =========================================, ",
      //   userRoles
      // );

      const roles = userRoles.map((ur: any) => ur.role);
      const permissions = roles.flatMap((role: any) =>
        role.rolePermissions.map((rp: any) => rp.permission)
      );

      // console.log("ROLES =========================================, ", roles);

      // Generate tokens
      const tokens = AuthUtils.generateTokens(user, roles, permissions);

      // Create audit log
      await Database.createAuditLog(
        user.id,
        "USER_REGISTER",
        "user",
        user.id,
        null,
        { email: user.email, userType: user.userType }
      );

      // Remove password hash from response
      const { passwordHash: _, ...userResponse } = user;

      return {
        success: true,
        data: { user: userResponse as User, tokens },
      };
    } catch (error: any) {
      console.error("Registration error:", error);

      // console.log("ERROR =========================================, ", error);

      if (error.code === "P2002") {
        return {
          success: false,
          error: {
            code: "USER_ALREADY_EXISTS",
            message: "User with this email or phone number already exists",
            statusCode: 409,
          },
        };
      }

      return {
        success: false,
        error: {
          code: "REGISTRATION_FAILED",
          message: "Failed to register user",
          statusCode: 500,
        },
      };
    }
  }

  // User login
  public static async login(loginData: any): Promise<
    ServiceResponse<{
      user: User;
      tokens: AuthTokens;
      roles: any[];
      permissions: any[];
    }>
  > {
    try {
      // Validate input
      const validatedData = loginSchema.parse(loginData);

      const prisma = Database.getInstance();

      // Find user
      const user: any = await prisma.user.findUnique({
        where: { email: validatedData.email },
      });

      if (!user) {
        return {
          success: false,
          error: {
            code: "INVALID_CREDENTIALS",
            message: "Invalid email or password",
            statusCode: 401,
          },
        };
      }

      // Check if user is active
      if (user.status !== "ACTIVE") {
        return {
          success: false,
          error: {
            code: "ACCOUNT_INACTIVE",
            message: "Account is not active",
            statusCode: 401,
          },
        };
      }

      // Verify password
      const isPasswordValid = await Utils.comparePassword(
        validatedData.password,
        user.passwordHash
      );

      if (!isPasswordValid) {
        return {
          success: false,
          error: {
            code: "INVALID_CREDENTIALS",
            message: "Invalid email or password",
            statusCode: 401,
          },
        };
      }

      // Get user roles and permissions
      const userRoles = await prisma.userRole.findMany({
        where: { userId: user.id, isActive: true },
        include: {
          role: {
            include: {
              rolePermissions: {
                include: { permission: true },
              },
            },
          },
        },
      });

      const roles = userRoles.map((ur: any) => ur.role);
      const permissions = roles.flatMap((role: any) =>
        role.rolePermissions.map((rp: any) => rp.permission)
      );

      // Generate tokens
      const tokens = AuthUtils.generateTokens(user, roles, permissions);

      // Update last login
      await prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
      });

      // Create audit log
      await Database.createAuditLog(
        user.id,
        "USER_LOGIN",
        "user",
        user.id,
        null,
        { email: user.email }
      );

      // Remove password hash from response
      const { passwordHash: _, ...userResponse } = user;

      return {
        success: true,
        data: { user: userResponse as User, tokens, roles, permissions },
      };
    } catch (error: any) {
      console.error("Login error:", error);

      return {
        success: false,
        error: {
          code: "LOGIN_FAILED",
          message: "Failed to login user",
          statusCode: 500,
        },
      };
    }
  }

  // Refresh token
  public static async refreshToken(
    tokenData: any
  ): Promise<ServiceResponse<AuthTokens>> {
    try {
      // Validate input
      const validatedData = refreshTokenSchema.parse(tokenData);

      // Verify refresh token
      const tokenPayload = AuthUtils.verifyRefreshToken(
        validatedData.refreshToken
      );

      if (!tokenPayload) {
        return {
          success: false,
          error: {
            code: "INVALID_REFRESH_TOKEN",
            message: "Invalid or expired refresh token",
            statusCode: 401,
          },
        };
      }

      const prisma = Database.getInstance();

      // Find user
      const user: any = await prisma.user.findUnique({
        where: { id: tokenPayload.sub },
      });

      if (!user || user.status !== "ACTIVE") {
        return {
          success: false,
          error: {
            code: "USER_NOT_FOUND",
            message: "User not found or inactive",
            statusCode: 401,
          },
        };
      }

      // Get user roles and permissions
      const userRoles = await prisma.userRole.findMany({
        where: { userId: user.id, isActive: true },
        include: {
          role: {
            include: {
              rolePermissions: {
                include: { permission: true },
              },
            },
          },
        },
      });

      const roles = userRoles.map((ur: any) => ur.role);
      const permissions = roles.flatMap((role: any) =>
        role.rolePermissions.map((rp: any) => rp.permission)
      );

      // Generate new tokens
      const tokens = AuthUtils.generateTokens(user, roles, permissions);

      return {
        success: true,
        data: tokens,
      };
    } catch (error: any) {
      console.error("Token refresh error:", error);

      return {
        success: false,
        error: {
          code: "TOKEN_REFRESH_FAILED",
          message: "Failed to refresh token",
          statusCode: 500,
        },
      };
    }
  }

  // Forgot password - initiate password reset
  public static async forgotPassword(
    forgotData: any
  ): Promise<ServiceResponse<{ message: string }>> {
    try {
      // Validate input
      const validatedData = forgotPasswordSchema.parse(forgotData);

      const prisma = Database.getInstance();

      // Find user by email
      const user = await prisma.user.findUnique({
        where: { email: validatedData.email },
      });

      if (!user) {
        // For security, don't reveal if email exists or not
        return {
          success: true,
          data: {
            message:
              "If an account with this email exists, a password reset link has been sent.",
          },
        };
      }

      // Generate reset token (simple approach for now)
      const resetToken = require("crypto").randomBytes(32).toString("hex");
      const resetTokenExpiry = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes

      // For now, store in a simple in-memory map (in production, use Redis or database)
      // This is just for demonstration - in production, use proper storage
      const globalAny = global as any;
      globalAny.passwordResetTokens =
        globalAny.passwordResetTokens || new Map();
      globalAny.passwordResetTokens.set(resetToken, {
        userId: user.id,
        email: user.email,
        expiresAt: resetTokenExpiry,
        used: false,
      });

      // Send email with reset link
      // For now, we'll just log it. In production, integrate with email service
      console.log(`Password reset requested for ${user.email}`);
      console.log(`Reset token: ${resetToken}`);
      console.log(
        `Reset link: ${process.env.FRONTEND_URL}/reset-password?token=${resetToken}&email=${user.email}`
      );

      // TODO: Send actual email
      // await EmailService.sendPasswordResetEmail(user.email, resetToken);

      return {
        success: true,
        data: {
          message:
            "If an account with this email exists, a password reset link has been sent.",
        },
      };
    } catch (error: any) {
      console.error("Forgot password error:", error);

      return {
        success: false,
        error: {
          code: "FORGOT_PASSWORD_FAILED",
          message: "Failed to initiate password reset",
          statusCode: 500,
        },
      };
    }
  }

  // Change password
  public static async changePassword(
    userId: string,
    passwordData: any
  ): Promise<ServiceResponse<{ message: string }>> {
    try {
      // Validate input
      const validatedData = changePasswordSchema.parse(passwordData);

      const prisma = Database.getInstance();

      // Find user
      const user = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!user) {
        return {
          success: false,
          error: {
            code: "USER_NOT_FOUND",
            message: "User not found",
            statusCode: 404,
          },
        };
      }

      // Verify current password
      const isCurrentPasswordValid = await Utils.comparePassword(
        validatedData.currentPassword,
        user.passwordHash
      );

      if (!isCurrentPasswordValid) {
        return {
          success: false,
          error: {
            code: "INVALID_CURRENT_PASSWORD",
            message: "Current password is incorrect",
            statusCode: 400,
          },
        };
      }

      // Hash new password
      const newPasswordHash = await Utils.hashPassword(
        validatedData.newPassword
      );

      // Update password
      await prisma.user.update({
        where: { id: userId },
        data: { passwordHash: newPasswordHash },
      });

      // Create audit log
      await Database.createAuditLog(
        userId,
        "PASSWORD_CHANGED",
        "user",
        userId,
        null,
        { email: user.email }
      );

      return {
        success: true,
        data: { message: "Password changed successfully" },
      };
    } catch (error: any) {
      console.error("Change password error:", error);

      return {
        success: false,
        error: {
          code: "PASSWORD_CHANGE_FAILED",
          message: "Failed to change password",
          statusCode: 500,
        },
      };
    }
  }

  // Reset password
  public static async resetPassword(
    resetData: any
  ): Promise<ServiceResponse<{ message: string }>> {
    try {
      // Validate input
      const validatedData = resetPasswordSchema.parse(resetData);

      const prisma = Database.getInstance();

      // Find user by email
      const user = await prisma.user.findUnique({
        where: { email: validatedData.email },
      });

      if (!user) {
        return {
          success: false,
          error: {
            code: "USER_NOT_FOUND",
            message: "User not found",
            statusCode: 404,
          },
        };
      }

      // Validate the reset token from our in-memory storage
      const globalAny = global as any;
      const tokenData = globalAny.passwordResetTokens?.get(validatedData.token);

      if (
        !tokenData ||
        tokenData.used ||
        new Date() > tokenData.expiresAt ||
        tokenData.email !== validatedData.email
      ) {
        return {
          success: false,
          error: {
            code: "INVALID_RESET_TOKEN",
            message: "Invalid or expired reset token",
            statusCode: 400,
          },
        };
      }

      // Mark token as used
      tokenData.used = true;

      // Hash new password
      const newPasswordHash = await Utils.hashPassword(
        validatedData.newPassword
      );

      // Update password
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash: newPasswordHash },
      });

      // Create audit log
      await Database.createAuditLog(
        user.id,
        "PASSWORD_RESET",
        "user",
        user.id,
        null,
        { email: user.email }
      );

      return {
        success: true,
        data: { message: "Password reset successfully" },
      };
    } catch (error: any) {
      console.error("Reset password error:", error);

      return {
        success: false,
        error: {
          code: "PASSWORD_RESET_FAILED",
          message: "Failed to reset password",
          statusCode: 500,
        },
      };
    }
  }

  // Verify email
  public static async verifyEmail(
    verificationData: any
  ): Promise<ServiceResponse<{ message: string }>> {
    try {
      // Validate input
      const validatedData = verifyEmailSchema.parse(verificationData);

      const prisma = Database.getInstance();

      // Here you would validate the email verification token
      // For now, we'll just return success

      return {
        success: true,
        data: { message: "Email verified successfully" },
      };
    } catch (error: any) {
      console.error("Email verification error:", error);

      return {
        success: false,
        error: {
          code: "EMAIL_VERIFICATION_FAILED",
          message: "Failed to verify email",
          statusCode: 500,
        },
      };
    }
  }

  // Verify phone
  public static async verifyPhone(
    verificationData: any
  ): Promise<ServiceResponse<{ message: string }>> {
    try {
      // Validate input
      const validatedData = verifyPhoneSchema.parse(verificationData);

      const prisma = Database.getInstance();

      // Here you would validate the phone verification code
      // For now, we'll just return success

      return {
        success: true,
        data: { message: "Phone verified successfully" },
      };
    } catch (error: any) {
      console.error("Phone verification error:", error);

      return {
        success: false,
        error: {
          code: "PHONE_VERIFICATION_FAILED",
          message: "Failed to verify phone",
          statusCode: 500,
        },
      };
    }
  }
}

export default AuthService;
