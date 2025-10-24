// ============================================================================
// AUTHENTICATION CONTROLLER
// ============================================================================

import { ApiResponse, HttpStatus } from "@josephboadi/transport-shared";
import { Request, Response } from "express";
import { AuthService } from "../services/auth.service";

export class AuthController {
  // Register new user
  public static async register(req: Request, res: Response): Promise<void> {
    console.log(
      "REGISTER BODY============================================================, ",
      req.body
    );
    try {
      const result = await AuthService.register(req.body);

      console.log(
        "REGISTER RESULT============================================================, ",
        result
      );
      if (result.success) {
        const response: ApiResponse = {
          success: true,
          data: result.data,
        };
        res.status(HttpStatus.CREATED).json(response);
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
      console.error("Register controller error:", error);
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

  // Login user
  public static async login(req: Request, res: Response): Promise<void> {
    try {
      const result = await AuthService.login(req.body);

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
      console.error("Login controller error:", error);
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

  // Refresh token
  public static async refreshToken(req: Request, res: Response): Promise<void> {
    try {
      const result = await AuthService.refreshToken(req.body);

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
      console.error("Refresh token controller error:", error);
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

  // Change password
  public static async changePassword(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      // Extract user ID from JWT token (would be added by auth middleware)
      const userId = (req as any).user?.sub;

      if (!userId) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "User not authenticated",
          },
        };
        res.status(HttpStatus.UNAUTHORIZED).json(response);
        return;
      }

      const result = await AuthService.changePassword(userId, req.body);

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
      console.error("Change password controller error:", error);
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

  // Forgot password - initiate password reset
  public static async forgotPassword(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const result = await AuthService.forgotPassword(req.body);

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
      console.error("Forgot password controller error:", error);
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

  // Reset password
  public static async resetPassword(
    req: Request,
    res: Response
  ): Promise<void> {
    try {
      const result = await AuthService.resetPassword(req.body);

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
      console.error("Reset password controller error:", error);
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

  // Verify email
  public static async verifyEmail(req: Request, res: Response): Promise<void> {
    try {
      const result = await AuthService.verifyEmail(req.body);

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
      console.error("Verify email controller error:", error);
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

  // Verify phone
  public static async verifyPhone(req: Request, res: Response): Promise<void> {
    try {
      const result = await AuthService.verifyPhone(req.body);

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
      console.error("Verify phone controller error:", error);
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

  // Logout user (client-side token invalidation)
  public static async logout(req: Request, res: Response): Promise<void> {
    try {
      // In a real implementation, you would add the token to a blacklist
      // For now, we'll just return success
      const response: ApiResponse = {
        success: true,
        data: { message: "Logged out successfully" },
      };
      res.status(HttpStatus.OK).json(response);
    } catch (error: any) {
      console.error("Logout controller error:", error);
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

export default AuthController;
