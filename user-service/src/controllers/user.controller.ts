// ============================================================================
// USER CONTROLLER
// ============================================================================

import { ApiResponse, HttpStatus } from "@josephboadi/transport-shared";
import { Request, Response } from "express";
import { UserService } from "../services/user.service";

export class UserController {
  // Get user by ID
  public static async getUserById(req: Request, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const result = await UserService.getUserById(userId);

      if (result.success) {
        const response: ApiResponse = {
          success: true,
          data: result.data,
        };
        res.status(HttpStatus.OK).json(response);
      } else {
        const response: ApiResponse = {
          success: false,
          error: result.error,
        };
        res
          .status(result.error?.statusCode || HttpStatus.INTERNAL_SERVER_ERROR)
          .json(response);
      }
    } catch (error: any) {
      console.error("Get user controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Internal server error",
        },
      };
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response);
    }
  }

  // Get current user profile
  public static async getCurrentUser(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const userId =
        (req as any).user?.sub || (req.headers["x-user-id"] as string);

      if (!userId) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "USER_ID_REQUIRED",
            message: "User ID is required",
          },
        };
        res.status(HttpStatus.BAD_REQUEST).json(response);
        return;
      }

      const result = await UserService.getUserById(userId);

      if (result.success) {
        const response: ApiResponse = {
          success: true,
          data: result.data,
        };
        res.status(HttpStatus.OK).json(response);
      } else {
        const response: ApiResponse = {
          success: false,
          error: result.error,
        };
        res
          .status(result.error?.statusCode || HttpStatus.INTERNAL_SERVER_ERROR)
          .json(response);
      }
    } catch (error: any) {
      console.error("Get current user controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Internal server error",
        },
      };
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response);
    }
  }

  // Update user profile
  public static async updateUserProfile(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const userId =
        (req as any).user?.sub || (req.headers["x-user-id"] as string);

      if (!userId) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "USER_ID_REQUIRED",
            message: "User ID is required",
          },
        };
        res.status(HttpStatus.BAD_REQUEST).json(response);
        return;
      }

      const result = await UserService.updateUserProfile(userId, req.body);

      if (result.success) {
        const response: ApiResponse = {
          success: true,
          data: result.data,
        };
        res.status(HttpStatus.OK).json(response);
      } else {
        const response: ApiResponse = {
          success: false,
          error: result.error,
        };
        res
          .status(result.error?.statusCode || HttpStatus.INTERNAL_SERVER_ERROR)
          .json(response);
      }
    } catch (error: any) {
      console.error("Update user profile controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Internal server error",
        },
      };
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response);
    }
  }

  // Update user status
  public static async updateUserStatus(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { userId } = req.params;
      const updatedBy =
        (req as any).user?.sub || (req.headers["x-user-id"] as string);

      if (!updatedBy) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "USER_ID_REQUIRED",
            message: "User ID is required",
          },
        };
        res.status(HttpStatus.BAD_REQUEST).json(response);
        return;
      }

      const result = await UserService.updateUserStatus(
        userId,
        req.body,
        updatedBy
      );

      if (result.success) {
        const response: ApiResponse = {
          success: true,
          data: result.data,
        };
        res.status(HttpStatus.OK).json(response);
      } else {
        const response: ApiResponse = {
          success: false,
          error: result.error,
        };
        res
          .status(result.error?.statusCode || HttpStatus.INTERNAL_SERVER_ERROR)
          .json(response);
      }
    } catch (error: any) {
      console.error("Update user status controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Internal server error",
        },
      };
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response);
    }
  }

  // Get users with pagination
  public static async getUsers(req: Request, res: Response): Promise<void> {
    try {
      const result = await UserService.getUsers(req.query);

      if (result.success) {
        const response: ApiResponse = {
          success: true,
          data: result.data,
        };
        res.status(HttpStatus.OK).json(response);
      } else {
        const response: ApiResponse = {
          success: false,
          error: result.error,
        };
        res
          .status(result.error?.statusCode || HttpStatus.INTERNAL_SERVER_ERROR)
          .json(response);
      }
    } catch (error: any) {
      console.error("Get users controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Internal server error",
        },
      };
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response);
    }
  }

  // Delete user
  public static async deleteUser(req: Request, res: Response): Promise<void> {
    try {
      const { userId } = req.params;
      const deletedBy =
        (req as any).user?.sub || (req.headers["x-user-id"] as string);

      if (!deletedBy) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "USER_ID_REQUIRED",
            message: "User ID is required",
          },
        };
        res.status(HttpStatus.BAD_REQUEST).json(response);
        return;
      }

      const result = await UserService.deleteUser(userId, deletedBy);

      if (result.success) {
        const response: ApiResponse = {
          success: true,
          data: result.data,
        };
        res.status(HttpStatus.OK).json(response);
      } else {
        const response: ApiResponse = {
          success: false,
          error: result.error,
        };
        res
          .status(result.error?.statusCode || HttpStatus.INTERNAL_SERVER_ERROR)
          .json(response);
      }
    } catch (error: any) {
      console.error("Delete user controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Internal server error",
        },
      };
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response);
    }
  }

  // Reset user password (admin function)
  public static async resetUserPassword(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const { userId } = req.params;
      const { newPassword, generateTemporary } = req.body;
      const resetBy =
        (req as any).user?.sub || (req.headers["x-user-id"] as string);

      if (!resetBy) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "USER_ID_REQUIRED",
            message: "Admin user ID is required",
          },
        };
        res.status(HttpStatus.BAD_REQUEST).json(response);
        return;
      }

      let passwordToSet = newPassword;

      // Generate temporary password if requested
      if (generateTemporary) {
        passwordToSet = UserService.generateTemporaryPassword();
      }

      if (!passwordToSet) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "PASSWORD_REQUIRED",
            message: "Password is required",
          },
        };
        res.status(HttpStatus.BAD_REQUEST).json(response);
        return;
      }

      const result = await UserService.resetUserPassword(
        userId,
        passwordToSet,
        resetBy
      );

      if (result.success) {
        const response: ApiResponse = {
          success: true,
          data: result.data,
        };
        res.status(HttpStatus.OK).json(response);
      } else {
        const response: ApiResponse = {
          success: false,
          error: result.error,
        };
        res
          .status(result.error?.statusCode || HttpStatus.INTERNAL_SERVER_ERROR)
          .json(response);
      }
    } catch (error: any) {
      console.error("Reset user password controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Internal server error",
        },
      };
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response);
    }
  }

  // Get user statistics
  public static async getUserStats(req: Request, res: Response): Promise<void> {
    try {
      const result = await UserService.getUserStats();

      if (result.success) {
        const response: ApiResponse = {
          success: true,
          data: result.data,
        };
        res.status(HttpStatus.OK).json(response);
      } else {
        const response: ApiResponse = {
          success: false,
          error: result.error,
        };
        res
          .status(result.error?.statusCode || HttpStatus.INTERNAL_SERVER_ERROR)
          .json(response);
      }
    } catch (error: any) {
      console.error("Get user stats controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "INTERNAL_ERROR",
          message: "Internal server error",
        },
      };
      res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response);
    }
  }
}

export default UserController;
