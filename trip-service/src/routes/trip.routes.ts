// ============================================================================
// TRIP ROUTES
// ============================================================================

import {
  createTripSchema,
  tripProgressUpdateSchema,
  tripQuerySchema,
  updateTripStatusSchema,
} from "@josephboadi/transport-shared";
import { Router } from "express";
import TripController from "../controllers/trip.controller";
import {
  validateQuery,
  validateRequest,
} from "../middleware/validation.middleware";

const router = Router();
const tripController = new TripController();

// Trip Management Routes
router.post(
  "/trips",
  validateRequest(createTripSchema),
  tripController.createTrip
);
// Statistics Routes
router.get("/trips/stats", tripController.getTripStats);

// User-specific Routes
router.get("/trips/current", tripController.getCurrentTrip);
router.put(
  "/trips/:id",
  validateRequest(createTripSchema),
  tripController.updateTrip
);
router.get("/trips", validateQuery(tripQuerySchema), tripController.getTrips);
router.get("/trips/:id", tripController.getTripById);

router.put(
  "/trips/:id/status",
  validateRequest(updateTripStatusSchema),
  tripController.updateTripStatus
);

router.put(
  "/trips/:id/progress",
  validateRequest(tripProgressUpdateSchema),
  tripController.updateTripProgress
);
router.delete("/trips/:id", tripController.deleteTrip);

// Trip Search and Discovery Routes
router.get("/trips/by-route/:routeId", tripController.getTripsByRoute);
router.get("/trips/by-driver/:driverId", tripController.getTripsByDriver);

export default router;
