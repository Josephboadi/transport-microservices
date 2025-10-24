// ============================================================================
// ANALYTICS CONTROLLER
// ============================================================================

import { ApiResponse } from "@josephboadi/transport-shared";
import { Request, Response } from "express";
import AnalyticsService from "../services/analytics.service";

export class AnalyticsController {
  private analyticsService: AnalyticsService;

  constructor() {
    this.analyticsService = new AnalyticsService();
  }

  // Route Analytics
  getRouteAnalytics = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.analyticsService.getRouteAnalytics(req.query);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get route analytics controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_ROUTE_ANALYTICS_FAILED",
          message: "Failed to get route analytics",
        },
      };
      res.status(500).json(response);
    }
  };

  // Driver Analytics
  getDriverAnalytics = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.analyticsService.getDriverAnalytics(req.query);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get driver analytics controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_DRIVER_ANALYTICS_FAILED",
          message: "Failed to get driver analytics",
        },
      };
      res.status(500).json(response);
    }
  };

  // Revenue Reports
  getRevenueReport = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.analyticsService.getRevenueReport(req.query);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get revenue report controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_REVENUE_REPORT_FAILED",
          message: "Failed to get revenue report",
        },
      };
      res.status(500).json(response);
    }
  };

  // Occupancy Reports
  getOccupancyReport = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.analyticsService.getOccupancyReport(req.query);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get occupancy report controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_OCCUPANCY_REPORT_FAILED",
          message: "Failed to get occupancy report",
        },
      };
      res.status(500).json(response);
    }
  };

  // Dashboard Analytics
  getDashboardAnalytics = async (
    req: Request,
    res: Response
  ): Promise<void> => {
    try {
      const result = await this.analyticsService.getDashboardAnalytics();

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get dashboard analytics controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_DASHBOARD_ANALYTICS_FAILED",
          message: "Failed to get dashboard analytics",
        },
      };
      res.status(500).json(response);
    }
  };

  // Route-specific Analytics
  getRoutePerformance = async (req: Request, res: Response): Promise<void> => {
    try {
      const { routeId } = req.params;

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

      const result = await this.analyticsService.getRouteAnalytics({
        routeId,
        dateFrom:
          (req.query.dateFrom as string) ||
          new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
            .toISOString()
            .slice(0, 10),
        dateTo:
          (req.query.dateTo as string) || new Date().toISOString().slice(0, 10),
        groupBy: "DAY",
      });

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get route performance controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_ROUTE_PERFORMANCE_FAILED",
          message: "Failed to get route performance",
        },
      };
      res.status(500).json(response);
    }
  };

  // Driver-specific Analytics
  getDriverPerformance = async (req: Request, res: Response): Promise<void> => {
    try {
      const { driverId } = req.params;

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

      const result = await this.analyticsService.getDriverAnalytics({
        driverId,
        dateFrom:
          (req.query.dateFrom as string) ||
          new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
            .toISOString()
            .slice(0, 10),
        dateTo:
          (req.query.dateTo as string) || new Date().toISOString().slice(0, 10),
        groupBy: "DAY",
      });

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get driver performance controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_DRIVER_PERFORMANCE_FAILED",
          message: "Failed to get driver performance",
        },
      };
      res.status(500).json(response);
    }
  };

  // Export Analytics Data
  exportAnalytics = async (req: Request, res: Response): Promise<void> => {
    try {
      const { type, format } = req.query;

      if (!type || !format) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "VALIDATION_ERROR",
            message: "Type and format are required",
          },
        };
        res.status(400).json(response);
        return;
      }

      let data: any;

      switch (type) {
        case "route":
          data = await this.analyticsService.getRouteAnalytics(req.query);
          break;
        case "driver":
          data = await this.analyticsService.getDriverAnalytics(req.query);
          break;
        case "revenue":
          data = await this.analyticsService.getRevenueReport(req.query);
          break;
        case "occupancy":
          data = await this.analyticsService.getOccupancyReport(req.query);
          break;
        default:
          const response: ApiResponse = {
            success: false,
            error: {
              code: "INVALID_TYPE",
              message: "Invalid analytics type",
            },
          };
          res.status(400).json(response);
          return;
      }

      if (!data.success) {
        const statusCode = this.getStatusCodeFromError(data.error?.code);
        res.status(statusCode).json(data);
        return;
      }

      // Set appropriate headers for file download
      const filename = `analytics-${type}-${new Date()
        .toISOString()
        .slice(0, 10)}.${format}`;

      if (format === "csv") {
        res.setHeader("Content-Type", "text/csv");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="${filename}"`
        );
        // Convert data to CSV format (simplified)
        res.send(this.convertToCSV(data.data));
      } else if (format === "json") {
        res.setHeader("Content-Type", "application/json");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="${filename}"`
        );
        res.json(data);
      } else {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "INVALID_FORMAT",
            message: "Invalid export format",
          },
        };
        res.status(400).json(response);
      }
    } catch (error: any) {
      console.error("Export analytics controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "EXPORT_ANALYTICS_FAILED",
          message: "Failed to export analytics",
        },
      };
      res.status(500).json(response);
    }
  };

  // Helper method to convert data to CSV
  private convertToCSV(data: any): string {
    // Simplified CSV conversion - in a real implementation, you'd want a more robust solution
    if (!data || !data.analytics) {
      return "No data available";
    }

    const headers = Object.keys(data.analytics[0] || {});
    const csvRows = [headers.join(",")];

    data.analytics.forEach((row: any) => {
      const values = headers.map((header) => {
        const value = row[header];
        return typeof value === "string" ? `"${value}"` : value;
      });
      csvRows.push(values.join(","));
    });

    return csvRows.join("\n");
  }

  // Helper method to get status code from error code
  private getStatusCodeFromError(errorCode?: string): number {
    switch (errorCode) {
      case "VALIDATION_ERROR":
      case "INVALID_TYPE":
      case "INVALID_FORMAT":
        return 400;
      case "UNAUTHORIZED":
        return 401;
      case "FORBIDDEN":
        return 403;
      default:
        return 500;
    }
  }
}

export default AnalyticsController;
