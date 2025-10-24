// ============================================================================
// BOOKING CONTROLLER
// ============================================================================

import { ApiResponse } from "@josephboadi/transport-shared";
import { Request, Response } from "express";
import BookingService from "../services/booking.service";

export class BookingController {
  private bookingService: BookingService;

  constructor() {
    this.bookingService = new BookingService();
  }

  // Booking Management
  createBooking = async (req: Request, res: Response): Promise<void> => {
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

      const result = await this.bookingService.createBooking(req.body, userId);

      if (result.success) {
        res.status(201).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Create booking controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "CREATE_BOOKING_FAILED",
          message: "Failed to create booking",
        },
      };
      res.status(500).json(response);
    }
  };

  getBookings = async (req: Request, res: Response): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const filters = {
        userId: req.query.userId as string,
        tripId: req.query.tripId as string,
        status: req.query.status as string,
        dateFrom: req.query.dateFrom as string,
        dateTo: req.query.dateTo as string,
      };

      const result = await this.bookingService.getBookings(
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
      console.error("Get bookings controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_BOOKINGS_FAILED",
          message: "Failed to get bookings",
        },
      };
      res.status(500).json(response);
    }
  };

  getBookingById = async (req: Request, res: Response): Promise<void> => {
    try {
      const { id } = req.params;

      // Validate UUID format
      const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(id)) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid booking ID format",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result = await this.bookingService.getBookingById(id);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get booking controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_BOOKING_FAILED",
          message: "Failed to get booking",
        },
      };
      res.status(500).json(response);
    }
  };

  cancelBooking = async (req: Request, res: Response): Promise<void> => {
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

      const result = await this.bookingService.cancelBooking(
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
      console.error("Cancel booking controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "CANCEL_BOOKING_FAILED",
          message: "Failed to cancel booking",
        },
      };
      res.status(500).json(response);
    }
  };

  // Passenger Verification
  verifyPassenger = async (req: Request, res: Response): Promise<void> => {
    try {
      const verifiedBy = req.headers["x-user-id"] as string;
      const { verificationCode, action } = req.body;

      if (!verificationCode || !action) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Verification code and action are required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result = await this.bookingService.verifyPassenger(
        verificationCode,
        action,
        verifiedBy
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Verify passenger controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "VERIFY_PASSENGER_FAILED",
          message: "Failed to verify passenger",
        },
      };
      res.status(500).json(response);
    }
  };

  rateBooking = async (req: Request, res: Response): Promise<void> => {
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

      const result = await this.bookingService.rateBooking(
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
      console.error("Rate booking controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "RATE_BOOKING_FAILED",
          message: "Failed to rate booking",
        },
      };
      res.status(500).json(response);
    }
  };

  // Get current user's bookings
  getMyBookings = async (req: Request, res: Response): Promise<void> => {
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

      // Validate UUID format for userId
      const uuidRegex =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
      if (!uuidRegex.test(userId)) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid user ID format",
          },
        };
        res.status(400).json(response);
        return;
      }

      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const result = await this.bookingService.getBookingsByUser(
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
      console.error("Get my bookings controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_MY_BOOKINGS_FAILED",
          message: "Failed to get my bookings",
        },
      };
      res.status(500).json(response);
    }
  };

  // User-specific bookings
  getUserBookings = async (req: Request, res: Response): Promise<void> => {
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

      const result = await this.bookingService.getBookingsByUser(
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
      console.error("Get user bookings controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_USER_BOOKINGS_FAILED",
          message: "Failed to get user bookings",
        },
      };
      res.status(500).json(response);
    }
  };

  // Statistics
  getBookingStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.bookingService.getBookingStats();

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get booking stats controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_BOOKING_STATS_FAILED",
          message: "Failed to get booking statistics",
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
      case "TRIP_NOT_FOUND":
      case "INVALID_VERIFICATION_CODE":
        return 404;
      case "UNAUTHORIZED":
        return 401;
      case "TRIP_NOT_AVAILABLE":
      case "NO_AVAILABLE_SEATS":
      case "BOOKING_ALREADY_EXISTS":
      case "BOOKING_ALREADY_COMPLETED":
      case "BOOKING_ALREADY_CANCELLED":
      case "TRIP_IN_PROGRESS":
      case "PASSENGER_ALREADY_BOARDED":
      case "BOOKING_NOT_COMPLETED":
      case "BOOKING_ALREADY_RATED":
        return 409;
      default:
        return 500;
    }
  }
}

export default BookingController;
