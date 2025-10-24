// ============================================================================
// PAYMENT CONTROLLER
// ============================================================================

import { ApiResponse } from "@josephboadi/transport-shared";
import { Request, Response } from "express";
import PaymentService from "../services/payment.service";

export class PaymentController {
  private paymentService: PaymentService;

  constructor() {
    this.paymentService = new PaymentService();
  }

  // Payment Processing
  createPaymentIntent = async (req: Request, res: Response): Promise<void> => {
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

      const result = await this.paymentService.processPayment(req.body, userId);

      if (result.success) {
        res.status(201).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Create payment intent controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "CREATE_PAYMENT_INTENT_FAILED",
          message: "Failed to create payment intent",
        },
      };
      res.status(500).json(response);
    }
  };

  processPayment = async (req: Request, res: Response): Promise<void> => {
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

      const result = await this.paymentService.processPayment(req.body, userId);

      if (result.success) {
        res.status(201).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Process payment controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "PROCESS_PAYMENT_FAILED",
          message: "Failed to process payment",
        },
      };
      res.status(500).json(response);
    }
  };

  verifyPayment = async (req: Request, res: Response): Promise<void> => {
    try {
      const { reference } = req.params;

      if (!reference) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Payment reference is required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result = await this.paymentService.verifyPayment(reference);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Verify payment controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "VERIFY_PAYMENT_FAILED",
          message: "Failed to verify payment",
        },
      };
      res.status(500).json(response);
    }
  };

  refundPayment = async (req: Request, res: Response): Promise<void> => {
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

      const result = await this.paymentService.refundPayment(
        req.params.id,
        req.body,
        userId
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Refund payment controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "REFUND_PAYMENT_FAILED",
          message: "Failed to refund payment",
        },
      };
      res.status(500).json(response);
    }
  };

  // Payment Methods Management
  addPaymentMethod = async (req: Request, res: Response): Promise<void> => {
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

      const result = await this.paymentService.addPaymentMethod(
        req.body,
        userId
      );

      if (result.success) {
        res.status(201).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Add payment method controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "ADD_PAYMENT_METHOD_FAILED",
          message: "Failed to add payment method",
        },
      };
      res.status(500).json(response);
    }
  };

  getUserPaymentMethods = async (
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

      const result = await this.paymentService.getUserPaymentMethods(userId);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get user payment methods controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_USER_PAYMENT_METHODS_FAILED",
          message: "Failed to get user payment methods",
        },
      };
      res.status(500).json(response);
    }
  };

  deletePaymentMethod = async (req: Request, res: Response): Promise<void> => {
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

      const result = await this.paymentService.deletePaymentMethod(
        req.params.id,
        userId
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Delete payment method controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "DELETE_PAYMENT_METHOD_FAILED",
          message: "Failed to delete payment method",
        },
      };
      res.status(500).json(response);
    }
  };

  // Payment History and Statistics
  getPayments = async (req: Request, res: Response): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const filters = {
        userId: req.query.userId as string,
        status: req.query.status as string,
        dateFrom: req.query.dateFrom as string,
        dateTo: req.query.dateTo as string,
      };

      const result = await this.paymentService.getPayments(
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
      console.error("Get payments controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_PAYMENTS_FAILED",
          message: "Failed to get payments",
        },
      };
      res.status(500).json(response);
    }
  };

  getPaymentStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.paymentService.getPaymentStats();

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get payment stats controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_PAYMENT_STATS_FAILED",
          message: "Failed to get payment statistics",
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
      case "BOOKING_NOT_FOUND":
      case "PAYMENT_NOT_FOUND":
      case "PAYMENT_METHOD_NOT_FOUND":
        return 404;
      case "UNAUTHORIZED":
        return 401;
      case "PAYMENT_ALREADY_COMPLETED":
      case "PAYMENT_ALREADY_VERIFIED":
      case "PAYMENT_ALREADY_REFUNDED":
      case "PAYMENT_NOT_COMPLETED":
      case "PAYMENT_ALREADY_EXISTS":
        return 409;
      default:
        return 500;
    }
  }
}

export default PaymentController;
