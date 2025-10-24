// ============================================================================
// LOCATION CONTROLLER
// ============================================================================

import { ApiResponse } from "@josephboadi/transport-shared";
import { Request, Response } from "express";
import LocationService from "../services/location.service";

export class LocationController {
  private locationService: LocationService;

  constructor() {
    this.locationService = new LocationService();
  }

  // Location Management
  createLocation = async (req: Request, res: Response): Promise<void> => {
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

      const result = await this.locationService.createLocation(
        req.body,
        createdBy
      );

      if (result.success) {
        res.status(201).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Create location controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "CREATE_LOCATION_FAILED",
          message: "Failed to create location",
        },
      };
      res.status(500).json(response);
    }
  };

  getLocations = async (req: Request, res: Response): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;

      const filters = {
        locationType: req.query.locationType as string,
        isActive: req.query.isActive
          ? req.query.isActive === "true"
          : undefined,
        search: req.query.search as string,
        latitude: req.query.latitude
          ? parseFloat(req.query.latitude as string)
          : undefined,
        longitude: req.query.longitude
          ? parseFloat(req.query.longitude as string)
          : undefined,
        radiusKm: req.query.radiusKm
          ? parseFloat(req.query.radiusKm as string)
          : undefined,
      };

      const result = await this.locationService.getLocations(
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
      console.error("Get locations controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_LOCATIONS_FAILED",
          message: "Failed to get locations",
        },
      };
      res.status(500).json(response);
    }
  };

  getLocationById = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.locationService.getLocationById(req.params.id);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get location controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_LOCATION_FAILED",
          message: "Failed to get location",
        },
      };
      res.status(500).json(response);
    }
  };

  updateLocation = async (req: Request, res: Response): Promise<void> => {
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

      const result = await this.locationService.updateLocation(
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
      console.error("Update location controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "UPDATE_LOCATION_FAILED",
          message: "Failed to update location",
        },
      };
      res.status(500).json(response);
    }
  };

  deleteLocation = async (req: Request, res: Response): Promise<void> => {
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

      const result = await this.locationService.deleteLocation(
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
      console.error("Delete location controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "DELETE_LOCATION_FAILED",
          message: "Failed to delete location",
        },
      };
      res.status(500).json(response);
    }
  };

  // Location Search and Discovery
  searchNearbyLocations = async (
    req: Request,
    res: Response
  ): Promise<void> => {
    try {
      const latitude = parseFloat(req.query.latitude as string);
      const longitude = parseFloat(req.query.longitude as string);
      const radiusKm = parseFloat(req.query.radiusKm as string) || 10;
      const locationType = req.query.locationType as string;

      if (!latitude || !longitude) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Latitude and longitude are required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const result = await this.locationService.searchNearbyLocations(
        latitude,
        longitude,
        radiusKm,
        locationType
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Search nearby locations controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "SEARCH_NEARBY_LOCATIONS_FAILED",
          message: "Failed to search nearby locations",
        },
      };
      res.status(500).json(response);
    }
  };

  getLocationTypes = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.locationService.getLocationTypes();

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get location types controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_LOCATION_TYPES_FAILED",
          message: "Failed to get location types",
        },
      };
      res.status(500).json(response);
    }
  };

  // Statistics
  getLocationStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.locationService.getLocationStats();

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get location stats controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_LOCATION_STATS_FAILED",
          message: "Failed to get location statistics",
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
      case "LOCATION_NOT_FOUND":
        return 404;
      case "LOCATION_IN_USE":
        return 409;
      default:
        return 500;
    }
  }
}

export default LocationController;
