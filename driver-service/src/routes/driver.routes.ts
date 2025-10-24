// ============================================================================
// DRIVER ROUTES
// ============================================================================

import {
  createDriverSchema,
  createVehicleSchema,
  updateDriverSchema,
  uploadDriverDocumentSchema,
} from "@josephboadi/transport-shared";
import { Router } from "express";
import multer from "multer";
import { tmpdir } from "os";
import DriverController from "../controllers/driver.controller";
import { validateRequest } from "../middleware/validation.middleware";

const router = Router();
const driverController = new DriverController();

// Driver Management Routes
router.post(
  "/drivers",
  validateRequest(createDriverSchema),
  driverController.createDriver
);
router.get("/drivers", driverController.getDrivers);
router.get("/drivers/:id", driverController.getDriverById);
router.put(
  "/drivers/:id",
  validateRequest(updateDriverSchema),
  driverController.updateDriver
);

// Vehicle Management Routes
router.post(
  "/vehicles",
  validateRequest(createVehicleSchema),
  driverController.createVehicle
);
router.get("/vehicles", driverController.getVehicles);
router.get("/vehicles/:id", driverController.getVehicleById);
router.put("/drivers/:id/vehicle", driverController.assignVehicleToDriver);

// Document Management Routes
router.post(
  "/drivers/:id/documents",
  validateRequest(uploadDriverDocumentSchema),
  driverController.uploadDriverDocument
);

// Cloudinary Image Upload Route
const upload = multer({
  storage: multer.diskStorage({
    destination: tmpdir(),
    filename: (req, file, cb) => {
      cb(null, `${Date.now()}-${file.originalname}`);
    },
  }),
});
router.post(
  "/upload/image",
  upload.single("image"),
  driverController.uploadImageToCloudinary
);

// License Images Upload Route (Front and Back)
const licenseUpload = multer({
  storage: multer.diskStorage({
    destination: tmpdir(),
    filename: (req, file, cb) => {
      cb(null, `${Date.now()}-${file.originalname}`);
    },
  }),
});
router.post(
  "/upload/license-images",
  licenseUpload.fields([
    { name: "frontImage", maxCount: 1 },
    { name: "backImage", maxCount: 1 },
  ]),
  driverController.uploadLicenseImages
);

// Statistics Routes
router.get("/drivers/stats", driverController.getDriverStats);

export default router;
