// ============================================================================
// TRIP CONTROLLER
// ============================================================================

import { ApiResponse } from "@josephboadi/transport-shared";
import { Request, Response } from "express";
import TripService from "../services/trip.service";

export class TripController {
  private tripService: TripService;

  constructor() {
    this.tripService = new TripService();
  }

  // Trip Management
  createTrip = async (req: Request, res: Response): Promise<void> => {
    try {
      const createdBy = req.headers["x-user-id"] as string;

      if (!createdBy) {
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

      const result = await this.tripService.createTrip(req.body, createdBy);

      if (result.success) {
        res.status(201).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Create trip controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "CREATE_TRIP_FAILED",
          message: "Failed to create trip",
        },
      };
      res.status(500).json(response);
    }
  };

  // Trip Management
  updateTrip = async (req: Request, res: Response): Promise<void> => {
    try {
      const updatedBy = req.headers["x-user-id"] as string;

      if (!updatedBy) {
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

      const result = await this.tripService.updateTrip(
        req.params.id,
        req.body,
        updatedBy
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Update trip controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "UPDATE_TRIP_FAILED",
          message: "Failed to update trip",
        },
      };
      res.status(500).json(response);
    }
  };

  getTrips = async (req: Request, res: Response): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const filters = {
        routeId: req.query.routeId as string,
        driverId: req.query.driverId as string,
        status: req.query.status as string,
        scheduledDate: req.query.scheduledDate as string,
        dateFrom: req.query.dateFrom as string,
        dateTo: req.query.dateTo as string,
        includePassengers: req.query.includePassengers === "true",
      };

      const result = await this.tripService.getTrips(page, limit, filters);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get trips controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_TRIPS_FAILED",
          message: "Failed to get trips",
        },
      };
      res.status(500).json(response);
    }
  };

  getTripById = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.tripService.getTripById(req.params.id);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get trip controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_TRIP_FAILED",
          message: "Failed to get trip",
        },
      };
      res.status(500).json(response);
    }
  };

  updateTripStatus = async (req: Request, res: Response): Promise<void> => {
    try {
      const updatedBy = req.headers["x-user-id"] as string;

      if (!updatedBy) {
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

      const result = await this.tripService.updateTripStatus(
        req.params.id,
        req.body,
        updatedBy
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Update trip status controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "UPDATE_TRIP_STATUS_FAILED",
          message: "Failed to update trip status",
        },
      };
      res.status(500).json(response);
    }
  };

  updateTripProgress = async (req: Request, res: Response): Promise<void> => {
    try {
      const updatedBy = req.headers["x-user-id"] as string;

      if (!updatedBy) {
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

      const result = await this.tripService.updateTripProgress(
        req.params.id,
        req.body,
        updatedBy
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Update trip progress controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "UPDATE_TRIP_PROGRESS_FAILED",
          message: "Failed to update trip progress",
        },
      };
      res.status(500).json(response);
    }
  };

  deleteTrip = async (req: Request, res: Response): Promise<void> => {
    try {
      const deletedBy = req.headers["x-user-id"] as string;

      if (!deletedBy) {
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

      const result = await this.tripService.deleteTrip(
        req.params.id,
        deletedBy
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Delete trip controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "DELETE_TRIP_FAILED",
          message: "Failed to delete trip",
        },
      };
      res.status(500).json(response);
    }
  };

  // Trip Search and Discovery
  getTripsByRoute = async (req: Request, res: Response): Promise<void> => {
    try {
      const { routeId } = req.params;
      const { date } = req.query;

      if (!routeId) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Route ID is required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result = await this.tripService.getTripsByRoute(
        routeId,
        date as string
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get trips by route controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_TRIPS_BY_ROUTE_FAILED",
          message: "Failed to get trips by route",
        },
      };
      res.status(500).json(response);
    }
  };

  getTripsByDriver = async (req: Request, res: Response): Promise<void> => {
    try {
      const { driverId } = req.params;
      const { dateFrom, dateTo } = req.query;

      if (!driverId) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Driver ID is required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result = await this.tripService.getTripsByDriver(
        driverId,
        dateFrom as string,
        dateTo as string
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get trips by driver controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_TRIPS_BY_DRIVER_FAILED",
          message: "Failed to get trips by driver",
        },
      };
      res.status(500).json(response);
    }
  };

  // Statistics
  getTripStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.tripService.getTripStats();

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get trip stats controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_TRIP_STATS_FAILED",
          message: "Failed to get trip statistics",
        },
      };
      res.status(500).json(response);
    }
  };

  // Get current trip for user
  getCurrentTrip = async (req: Request, res: Response): Promise<void> => {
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

      const result = await this.tripService.getCurrentTripForUser(userId);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get current trip controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_CURRENT_TRIP_FAILED",
          message: "Failed to get current trip",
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
      case "TRIP_NOT_FOUND":
      case "ROUTE_NOT_FOUND_OR_INACTIVE":
        return 404;
      case "TRIP_HAS_ACTIVE_BOOKINGS":
        return 409;
      default:
        return 500;
    }
  }
}

export default TripController;
