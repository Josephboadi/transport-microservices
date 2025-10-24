// ============================================================================
// ROUTE CONTROLLER
// ============================================================================

import { ApiResponse } from "@josephboadi/transport-shared";
import { Request, Response } from "express";
import RouteService from "../services/route.service";

export class RouteController {
  private routeService: RouteService;

  constructor() {
    this.routeService = new RouteService();
  }

  // Route Management
  createRoute = async (req: Request, res: Response): Promise<void> => {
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

      const result = await this.routeService.createRoute(req.body, createdBy);

      if (result.success) {
        res.status(201).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Create route controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "CREATE_ROUTE_FAILED",
          message: "Failed to create route",
        },
      };
      res.status(500).json(response);
    }
  };

  getRoutes = async (req: Request, res: Response): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const filters = {
        isActive: req.query.isActive
          ? req.query.isActive === "true"
          : undefined,
        search: req.query.search as string,
        operatingDay: req.query.operatingDay
          ? parseInt(req.query.operatingDay as string)
          : undefined,
        pickupLocationId: req.query.pickupLocationId as string,
        dropoffLocationId: req.query.dropoffLocationId as string,
      };

      const result = await this.routeService.getRoutes(page, limit, filters);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get routes controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_ROUTES_FAILED",
          message: "Failed to get routes",
        },
      };
      res.status(500).json(response);
    }
  };

  getRouteById = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.routeService.getRouteById(req.params.id);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get route controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_ROUTE_FAILED",
          message: "Failed to get route",
        },
      };
      res.status(500).json(response);
    }
  };

  updateRoute = async (req: Request, res: Response): Promise<void> => {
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

      const result = await this.routeService.updateRoute(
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
      console.error("Update route controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "UPDATE_ROUTE_FAILED",
          message: "Failed to update route",
        },
      };
      res.status(500).json(response);
    }
  };

  deleteRoute = async (req: Request, res: Response): Promise<void> => {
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

      const result = await this.routeService.deleteRoute(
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
      console.error("Delete route controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "DELETE_ROUTE_FAILED",
          message: "Failed to delete route",
        },
      };
      res.status(500).json(response);
    }
  };

  // Route Search and Discovery
  searchRoutesByLocations = async (
    req: Request,
    res: Response
  ): Promise<void> => {
    try {
      const { pickupLocationId, dropoffLocationId } = req.query;

      if (!pickupLocationId || !dropoffLocationId) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Pickup location ID and dropoff location ID are required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result = await this.routeService.searchRoutesByLocations(
        pickupLocationId as string,
        dropoffLocationId as string
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Search routes controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "SEARCH_ROUTES_FAILED",
          message: "Failed to search routes",
        },
      };
      res.status(500).json(response);
    }
  };

  getRoutesByOperatingDay = async (
    req: Request,
    res: Response
  ): Promise<void> => {
    try {
      const operatingDay = parseInt(req.params.operatingDay);

      if (isNaN(operatingDay) || operatingDay < 0 || operatingDay > 6) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message:
              "Operating day must be a number between 0 (Sunday) and 6 (Saturday)",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result = await this.routeService.getRoutesByOperatingDay(
        operatingDay
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get routes by operating day controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_ROUTES_BY_OPERATING_DAY_FAILED",
          message: "Failed to get routes by operating day",
        },
      };
      res.status(500).json(response);
    }
  };

  // Statistics
  getRouteStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.routeService.getRouteStats();

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get route stats controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_ROUTE_STATS_FAILED",
          message: "Failed to get route statistics",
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
      case "ROUTE_NOT_FOUND":
        return 404;
      case "ROUTE_CODE_EXISTS":
      case "ROUTE_HAS_ACTIVE_TRIPS":
        return 409;
      default:
        return 500;
    }
  }
}

export default RouteController;
