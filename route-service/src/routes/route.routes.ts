// ============================================================================
// ROUTE ROUTES
// ============================================================================

import {
  createRouteSchema,
  routeQuerySchema,
  updateRouteSchema,
} from "@josephboadi/transport-shared";
import { Router } from "express";
import RouteController from "../controllers/route.controller";
import {
  validateQuery,
  validateRequest,
} from "../middleware/validation.middleware";

const router = Router();
const routeController = new RouteController();

// Route Management Routes
router.post(
  "/routes",
  validateRequest(createRouteSchema),
  routeController.createRoute
);
router.get(
  "/routes",
  validateQuery(routeQuerySchema),
  routeController.getRoutes
);
router.get("/routes/:id", routeController.getRouteById);
router.put(
  "/routes/:id",
  validateRequest(updateRouteSchema),
  routeController.updateRoute
);
router.delete("/routes/:id", routeController.deleteRoute);

// Route Search and Discovery Routes
router.get(
  "/routes/search/by-locations",
  routeController.searchRoutesByLocations
);
router.get(
  "/routes/by-operating-day/:operatingDay",
  routeController.getRoutesByOperatingDay
);

// Statistics Routes
router.get("/routes/stats", routeController.getRouteStats);

export default router;
