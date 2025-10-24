// ============================================================================
// USER SERVICE
// ============================================================================

import {
  Database,
  ServiceResponse,
  User,
  updateUserProfileSchema,
  updateUserStatusSchema,
  userQuerySchema,
} from "@josephboadi/transport-shared";

export class UserService {
  // Get user by ID
  public static async getUserById(
    userId: string
  ): Promise<ServiceResponse<User>> {
    try {
      const prisma = Database.getInstance();

      const user = await prisma.user.findUnique({
        where: { id: userId },
        include: {
          userRoles: {
            include: {
              role: {
                include: {
                  rolePermissions: {
                    include: { permission: true },
                  },
                },
              },
            },
          },
        },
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

      // Remove password hash from response
      const { passwordHash, ...userResponse } = user;

      return {
        success: true,
        data: userResponse as User,
      };
    } catch (error: any) {
      console.error("Get user error:", error);
      return {
        success: false,
        error: {
          code: "GET_USER_FAILED",
          message: "Failed to get user",
          statusCode: 500,
        },
      };
    }
  }

  // Update user profile
  public static async updateUserProfile(
    userId: string,
    profileData: any
  ): Promise<ServiceResponse<User>> {
    try {
      // Validate input
      const validatedData = updateUserProfileSchema.parse(profileData);

      const prisma = Database.getInstance();

      // Check if user exists
      const existingUser = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!existingUser) {
        return {
          success: false,
          error: {
            code: "USER_NOT_FOUND",
            message: "User not found",
            statusCode: 404,
          },
        };
      }

      // Check if phone number is already taken by another user
      if (
        validatedData.phoneNumber &&
        validatedData.phoneNumber !== existingUser.phoneNumber
      ) {
        const phoneExists = await prisma.user.findFirst({
          where: {
            phoneNumber: validatedData.phoneNumber,
            id: { not: userId },
          },
        });

        if (phoneExists) {
          return {
            success: false,
            error: {
              code: "PHONE_NUMBER_EXISTS",
              message: "Phone number already exists",
              statusCode: 409,
            },
          };
        }
      }

      // Update user
      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: {
          ...validatedData,
          dateOfBirth: validatedData.dateOfBirth
            ? new Date(validatedData.dateOfBirth)
            : null,
          updatedAt: new Date(),
        },
      });

      // Create audit log
      await Database.createAuditLog(
        userId,
        "USER_PROFILE_UPDATED",
        "user",
        userId,
        existingUser,
        validatedData
      );

      // Remove password hash from response
      const { passwordHash, ...userResponse } = updatedUser;

      return {
        success: true,
        data: userResponse as User,
      };
    } catch (error: any) {
      console.error("Update user profile error:", error);

      if (error.code === "P2002") {
        return {
          success: false,
          error: {
            code: "PHONE_NUMBER_EXISTS",
            message: "Phone number already exists",
            statusCode: 409,
          },
        };
      }

      return {
        success: false,
        error: {
          code: "UPDATE_USER_FAILED",
          message: "Failed to update user profile",
          statusCode: 500,
        },
      };
    }
  }

  // Update user status
  public static async updateUserStatus(
    userId: string,
    statusData: any,
    updatedBy: string
  ): Promise<ServiceResponse<User>> {
    try {
      // Validate input
      const validatedData = updateUserStatusSchema.parse(statusData);

      const prisma = Database.getInstance();

      // Check if user exists
      const existingUser = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!existingUser) {
        return {
          success: false,
          error: {
            code: "USER_NOT_FOUND",
            message: "User not found",
            statusCode: 404,
          },
        };
      }

      // Update user status
      const updatedUser = await prisma.user.update({
        where: { id: userId },
        data: {
          status: validatedData.status,
          updatedAt: new Date(),
        },
      });

      // Create audit log
      await Database.createAuditLog(
        updatedBy,
        "USER_STATUS_UPDATED",
        "user",
        userId,
        { status: existingUser.status },
        { status: validatedData.status }
      );

      // Remove password hash from response
      const { passwordHash, ...userResponse } = updatedUser;

      return {
        success: true,
        data: userResponse as User,
      };
    } catch (error: any) {
      console.error("Update user status error:", error);
      return {
        success: false,
        error: {
          code: "UPDATE_USER_STATUS_FAILED",
          message: "Failed to update user status",
          statusCode: 500,
        },
      };
    }
  }

  // Get users with pagination and filtering
  public static async getUsers(
    query: any
  ): Promise<ServiceResponse<{ users: User[]; meta: any }>> {
    try {
      // console.log(query);
      // Validate query parameters
      const validatedQuery = userQuerySchema.parse(query);

      const prisma = Database.getInstance();

      // Build where clause
      const where: any = {};

      if (validatedQuery.status) {
        where.status = validatedQuery.status;
      }

      if (validatedQuery.userType) {
        where.userType = validatedQuery.userType;
      }

      if (validatedQuery.search) {
        where.OR = [
          {
            firstName: { contains: validatedQuery.search, mode: "insensitive" },
          },
          {
            lastName: { contains: validatedQuery.search, mode: "insensitive" },
          },
          { email: { contains: validatedQuery.search, mode: "insensitive" } },
        ];
      }

      // Get pagination parameters
      const { skip, take, page, limit } = Database.getPaginationParams(
        validatedQuery.page,
        validatedQuery.limit
      );

      // Get total count
      const total = await prisma.user.count({ where });

      // Get users
      const users = await prisma.user.findMany({
        where,
        skip,
        take,
        orderBy: {
          [validatedQuery.sortBy]: validatedQuery.sortOrder,
        },
        select: {
          id: true,
          email: true,
          phoneNumber: true,
          firstName: true,
          lastName: true,
          userType: true,
          status: true,
          emailVerified: true,
          phoneVerified: true,
          profileImageUrl: true,
          dateOfBirth: true,
          lastLoginAt: true,
          createdAt: true,
          updatedAt: true,
        },
      });

      const totalPages = Math.ceil(total / limit);

      return {
        success: true,
        data: {
          users: users as User[],
          meta: {
            page,
            limit,
            total,
            totalPages,
            hasNext: page < totalPages,
            hasPrev: page > 1,
          },
        },
      };
    } catch (error: any) {
      console.error("Get users error:", error);
      return {
        success: false,
        error: {
          code: "GET_USERS_FAILED",
          message: "Failed to get users",
          statusCode: 500,
        },
      };
    }
  }

  // Delete user (soft delete)
  public static async deleteUser(
    userId: string,
    deletedBy: string
  ): Promise<ServiceResponse<{ message: string }>> {
    try {
      const prisma = Database.getInstance();

      // Check if user exists
      const existingUser = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!existingUser) {
        return {
          success: false,
          error: {
            code: "USER_NOT_FOUND",
            message: "User not found",
            statusCode: 404,
          },
        };
      }

      // Soft delete user
      await prisma.user.update({
        where: { id: userId },
        data: {
          status: "INACTIVE",
          updatedAt: new Date(),
        },
      });

      // Create audit log
      await Database.createAuditLog(
        deletedBy,
        "USER_DELETED",
        "user",
        userId,
        existingUser,
        { status: "INACTIVE" }
      );

      return {
        success: true,
        data: { message: "User deleted successfully" },
      };
    } catch (error: any) {
      console.error("Delete user error:", error);
      return {
        success: false,
        error: {
          code: "DELETE_USER_FAILED",
          message: "Failed to delete user",
          statusCode: 500,
        },
      };
    }
  }

  // Reset user password (admin function)
  public static async resetUserPassword(
    userId: string,
    newPassword: string,
    resetBy: string
  ): Promise<ServiceResponse<{ message: string; temporaryPassword?: string }>> {
    try {
      const prisma = Database.getInstance();

      // Check if user exists
      const existingUser = await prisma.user.findUnique({
        where: { id: userId },
      });

      if (!existingUser) {
        return {
          success: false,
          error: {
            code: "USER_NOT_FOUND",
            message: "User not found",
            statusCode: 404,
          },
        };
      }

      // Hash the new password
      const bcrypt = require("bcrypt");
      const saltRounds = 12;
      const passwordHash = await bcrypt.hash(newPassword, saltRounds);

      // Update user password
      await prisma.user.update({
        where: { id: userId },
        data: {
          passwordHash,
          updatedAt: new Date(),
        },
      });

      // Create audit log
      await Database.createAuditLog(
        resetBy,
        "USER_PASSWORD_RESET",
        "user",
        userId,
        { passwordReset: true },
        { passwordResetBy: resetBy }
      );

      return {
        success: true,
        data: {
          message: "Password reset successfully",
          temporaryPassword: newPassword,
        },
      };
    } catch (error: any) {
      console.error("Reset user password error:", error);
      return {
        success: false,
        error: {
          code: "RESET_PASSWORD_FAILED",
          message: "Failed to reset user password",
          statusCode: 500,
        },
      };
    }
  }

  // Generate temporary password
  public static generateTemporaryPassword(): string {
    const length = 12;
    const charset =
      "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
    let password = "";

    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length));
    }

    return password;
  }

  // Get user statistics
  public static async getUserStats(): Promise<ServiceResponse<any>> {
    try {
      const prisma = Database.getInstance();

      const [
        totalUsers,
        activeUsers,
        inactiveUsers,
        pendingUsers,
        suspendedUsers,
        passengers,
        drivers,
        admins,
      ] = await Promise.all([
        prisma.user.count(),
        prisma.user.count({ where: { status: "ACTIVE" } }),
        prisma.user.count({ where: { status: "INACTIVE" } }),
        prisma.user.count({ where: { status: "PENDING_VERIFICATION" } }),
        prisma.user.count({ where: { status: "SUSPENDED" } }),
        prisma.user.count({ where: { userType: "PASSENGER" } }),
        prisma.user.count({ where: { userType: "DRIVER" } }),
        prisma.user.count({ where: { userType: "ADMIN" } }),
      ]);

      return {
        success: true,
        data: {
          totalUsers,
          activeUsers,
          inactiveUsers,
          pendingUsers,
          suspendedUsers,
          passengers,
          drivers,
          admins,
        },
      };
    } catch (error: any) {
      console.error("Get user stats error:", error);
      return {
        success: false,
        error: {
          code: "GET_USER_STATS_FAILED",
          message: "Failed to get user statistics",
          statusCode: 500,
        },
      };
    }
  }
}

export default UserService;
