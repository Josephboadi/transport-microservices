// ============================================================================
// LOCATION ROUTES
// ============================================================================

import {
  createLocationSchema,
  updateLocationSchema,
} from "@josephboadi/transport-shared";
import { Router } from "express";
import LocationController from "../controllers/location.controller";
import { validateRequest } from "../middleware/validation.middleware";

const router = Router();
const locationController = new LocationController();

// Location Management Routes
router.post(
  "/locations",
  validateRequest(createLocationSchema),
  locationController.createLocation
);
router.get(
  "/locations",
  // validateQuery(locationQuerySchema),
  locationController.getLocations
);
router.get("/locations/:id", locationController.getLocationById);
router.put(
  "/locations/:id",
  validateRequest(updateLocationSchema),
  locationController.updateLocation
);
router.delete("/locations/:id", locationController.deleteLocation);

// Location Search and Discovery Routes
router.get(
  "/locations/search/nearby",
  locationController.searchNearbyLocations
);
router.get("/locations/types", locationController.getLocationTypes);

// Statistics Routes
router.get("/locations/stats", locationController.getLocationStats);

export default router;
