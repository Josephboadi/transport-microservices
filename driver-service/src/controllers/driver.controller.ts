// ============================================================================
// DRIVER CONTROLLER
// ============================================================================

import { ApiResponse } from "@josephboadi/transport-shared";
import { Request, Response } from "express";
import { unlink } from "fs/promises";
import CloudinaryService from "../services/cloudinary.service";
import DriverService from "../services/driver.service";

export class DriverController {
  private driverService: DriverService;
  private cloudinaryService: CloudinaryService;

  constructor() {
    this.driverService = new DriverService();
    this.cloudinaryService = new CloudinaryService();
  }

  // Driver Management
  createDriver = async (req: Request, res: Response): Promise<void> => {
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

      const result = await this.driverService.createDriver(req.body, createdBy);

      if (result.success) {
        res.status(201).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Create driver controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "CREATE_DRIVER_FAILED",
          message: "Failed to create driver",
        },
      };
      res.status(500).json(response);
    }
  };

  getDrivers = async (req: Request, res: Response): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const status = req.query.status as string;
      const search = req.query.search as string;

      const result = await this.driverService.getDrivers(
        page,
        limit,
        status,
        search
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get drivers controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_DRIVERS_FAILED",
          message: "Failed to get drivers",
        },
      };
      res.status(500).json(response);
    }
  };

  getDriverById = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.driverService.getDriverById(req.params.id);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get driver controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_DRIVER_FAILED",
          message: "Failed to get driver",
        },
      };
      res.status(500).json(response);
    }
  };

  updateDriver = async (req: Request, res: Response): Promise<void> => {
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

      const result = await this.driverService.updateDriver(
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
      console.error("Update driver controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "UPDATE_DRIVER_FAILED",
          message: "Failed to update driver",
        },
      };
      res.status(500).json(response);
    }
  };

  // Vehicle Management
  createVehicle = async (req: Request, res: Response): Promise<void> => {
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

      const result = await this.driverService.createVehicle(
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
      console.error("Create vehicle controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "CREATE_VEHICLE_FAILED",
          message: "Failed to create vehicle",
        },
      };
      res.status(500).json(response);
    }
  };

  getVehicles = async (req: Request, res: Response): Promise<void> => {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const search = req.query.search as string;

      const result = await this.driverService.getVehicles(page, limit, search);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get vehicles controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_VEHICLES_FAILED",
          message: "Failed to get vehicles",
        },
      };
      res.status(500).json(response);
    }
  };

  getVehicleById = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.driverService.getVehicleById(req.params.id);

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get vehicle controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_VEHICLE_FAILED",
          message: "Failed to get vehicle",
        },
      };
      res.status(500).json(response);
    }
  };

  assignVehicleToDriver = async (
    req: Request,
    res: Response
  ): Promise<void> => {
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

      const { vehicleId } = req.body;
      const result = await this.driverService.assignVehicleToDriver(
        req.params.id,
        vehicleId,
        updatedBy
      );

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Assign vehicle controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "ASSIGN_VEHICLE_FAILED",
          message: "Failed to assign vehicle",
        },
      };
      res.status(500).json(response);
    }
  };

  // Document Management
  uploadDriverDocument = async (req: Request, res: Response): Promise<void> => {
    try {
      const uploadedBy = req.headers["x-user-id"] as string;

      if (!uploadedBy) {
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

      console.log(
        "req.params.id============================================================, ",
        req.params.id
      );

      const result = await this.driverService.uploadDriverDocument(
        req.params.id,
        req.body,
        uploadedBy
      );

      if (result.success) {
        res.status(201).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Upload document controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "UPLOAD_DOCUMENT_FAILED",
          message: "Failed to upload document",
        },
      };
      res.status(500).json(response);
    }
  };

  // Cloudinary Image Upload
  uploadImageToCloudinary = async (
    req: Request,
    res: Response
  ): Promise<void> => {
    try {
      const uploadedBy = req.headers["x-user-id"] as string;

      if (!uploadedBy) {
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

      // Check if file exists
      if (!req.file) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "FILE_REQUIRED",
            message: "Image file is required",
          },
        };
        res.status(400).json(response);
        return;
      }

      // Upload to Cloudinary
      const uploadResult = await this.cloudinaryService.uploadImage(
        req.file.buffer,
        "driver-documents"
      );

      // Remove the file from local folder after upload
      if (req.file.path) {
        try {
          await unlink(req.file.path);
        } catch (unlinkError) {
          console.error("Error removing local file:", unlinkError);
        }
      }

      const response: ApiResponse = {
        success: true,
        data: {
          url: uploadResult.secure_url,
          publicId: uploadResult.public_id,
          format: uploadResult.format,
          size: uploadResult.bytes,
        },
      };

      res.status(200).json(response);
    } catch (error: any) {
      console.error("Cloudinary upload error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "UPLOAD_FAILED",
          message: "Failed to upload image to cloud storage",
        },
      };
      res.status(500).json(response);
    }
  };

  // Upload License Images (Front and Back)
  uploadLicenseImages = async (req: Request, res: Response): Promise<void> => {
    try {
      const uploadedBy = req.headers["x-user-id"] as string;

      if (!uploadedBy) {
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

      // Check if both files exist
      if (!req.files || !Array.isArray(req.files) || req.files.length !== 2) {
        const response: ApiResponse = {
          success: false,
          error: {
            code: "FILES_REQUIRED",
            message: "Both front and back license images are required",
          },
        };
        res.status(400).json(response);
        return;
      }

      const [frontFile, backFile] = req.files as Express.Multer.File[];

      // Upload front image
      const frontUploadResult = await this.cloudinaryService.uploadImage(
        frontFile.buffer,
        "driver-documents"
      );

      // Upload back image
      const backUploadResult = await this.cloudinaryService.uploadImage(
        backFile.buffer,
        "driver-documents"
      );

      // Remove files from local folder after upload
      if (frontFile.path) {
        try {
          await unlink(frontFile.path);
        } catch (unlinkError) {
          console.error("Error removing front file:", unlinkError);
        }
      }

      if (backFile.path) {
        try {
          await unlink(backFile.path);
        } catch (unlinkError) {
          console.error("Error removing back file:", unlinkError);
        }
      }

      const response: ApiResponse = {
        success: true,
        data: {
          frontImage: {
            url: frontUploadResult.secure_url,
            publicId: frontUploadResult.public_id,
            format: frontUploadResult.format,
            size: frontUploadResult.bytes,
          },
          backImage: {
            url: backUploadResult.secure_url,
            publicId: backUploadResult.public_id,
            format: backUploadResult.format,
            size: backUploadResult.bytes,
          },
          combinedUrl: JSON.stringify({
            front: frontUploadResult.secure_url,
            back: backUploadResult.secure_url,
          }),
        },
      };

      res.status(200).json(response);
    } catch (error: any) {
      console.error("License images upload error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "UPLOAD_FAILED",
          message: "Failed to upload license images to cloud storage",
        },
      };
      res.status(500).json(response);
    }
  };

  // Statistics
  getDriverStats = async (req: Request, res: Response): Promise<void> => {
    try {
      const result = await this.driverService.getDriverStats();

      if (result.success) {
        res.status(200).json(result);
      } else {
        const statusCode = this.getStatusCodeFromError(result.error?.code);
        res.status(statusCode).json(result);
      }
    } catch (error: any) {
      console.error("Get driver stats controller error:", error);
      const response: ApiResponse = {
        success: false,
        error: {
          code: "GET_DRIVER_STATS_FAILED",
          message: "Failed to get driver statistics",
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
      case "USER_NOT_FOUND":
      case "DRIVER_NOT_FOUND":
      case "VEHICLE_NOT_FOUND":
        return 404;
      case "DRIVER_ALREADY_EXISTS":
      case "LICENSE_NUMBER_EXISTS":
      case "REGISTRATION_NUMBER_EXISTS":
        return 409;
      default:
        return 500;
    }
  }
}

export default DriverController;
