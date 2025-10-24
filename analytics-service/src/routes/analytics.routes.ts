// ============================================================================
// ANALYTICS ROUTES
// ============================================================================

import {
  driverAnalyticsQuerySchema,
  occupancyReportSchema,
  revenueReportSchema,
  routeAnalyticsQuerySchema,
} from "@josephboadi/transport-shared";
import { Router } from "express";
import AnalyticsController from "../controllers/analytics.controller";
import { validateQuery } from "../middleware/validation.middleware";

const router = Router();
const analyticsController = new AnalyticsController();

// Analytics Routes
router.get(
  "/routes",
  validateQuery(routeAnalyticsQuerySchema),
  analyticsController.getRouteAnalytics
);
router.get(
  "/drivers",
  validateQuery(driverAnalyticsQuerySchema),
  analyticsController.getDriverAnalytics
);
router.get(
  "/revenue",
  validateQuery(revenueReportSchema),
  analyticsController.getRevenueReport
);
router.get(
  "/occupancy",
  validateQuery(occupancyReportSchema),
  analyticsController.getOccupancyReport
);
router.get("/dashboard", analyticsController.getDashboardAnalytics);

// Specific Entity Analytics
router.get(
  "/routes/:routeId/performance",
  analyticsController.getRoutePerformance
);
router.get(
  "/drivers/:driverId/performance",
  analyticsController.getDriverPerformance
);

// Export Routes
router.get("/export", analyticsController.exportAnalytics);

export default router;
