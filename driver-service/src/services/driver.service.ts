// ============================================================================
// DRIVER SERVICE
// ============================================================================

import {
  ApiResponse,
  createDriverSchema,
  createVehicleSchema,
  Database,
  updateDriverSchema,
  uploadDriverDocumentSchema,
} from "@josephboadi/transport-shared";

export class DriverService {
  private prisma = Database.getInstance();

  // Driver Management
  async createDriver(data: any, createdBy: string): Promise<ApiResponse> {
    try {
      const validatedData = createDriverSchema.parse(data);

      // Check if user exists
      const user = await this.prisma.user.findUnique({
        where: { id: validatedData.userId },
      });

      if (!user) {
        return {
          success: false,
          error: {
            code: "USER_NOT_FOUND",
            message: "User not found",
          },
        };
      }

      // Check if driver already exists for this user
      const existingDriver = await this.prisma.driver.findUnique({
        where: { userId: validatedData.userId },
      });

      if (existingDriver) {
        return {
          success: false,
          error: {
            code: "DRIVER_ALREADY_EXISTS",
            message: "Driver already exists for this user",
          },
        };
      }

      // Check if license number already exists
      const existingLicense = await this.prisma.driver.findUnique({
        where: { licenseNumber: validatedData.licenseNumber },
      });

      if (existingLicense) {
        return {
          success: false,
          error: {
            code: "LICENSE_NUMBER_EXISTS",
            message: "License number already exists",
          },
        };
      }

      const driver = await this.prisma.driver.create({
        data: {
          userId: validatedData.userId,
          licenseNumber: validatedData.licenseNumber,
          licenseExpiryDate: new Date(validatedData.licenseExpiryDate),
          emergencyContactName: validatedData.emergencyContactName,
          emergencyContactPhone: validatedData.emergencyContactPhone,
          backgroundCheckDate: validatedData.backgroundCheckDate
            ? new Date(validatedData.backgroundCheckDate)
            : null,
          backgroundCheckStatus: validatedData.backgroundCheckStatus,
        },
      });

      // Update user type to DRIVER
      await this.prisma.user.update({
        where: { id: validatedData.userId },
        data: { userType: "DRIVER" },
      });

      // Create audit log
      await Database.createAuditLog(
        createdBy,
        "DRIVER_CREATED",
        "driver",
        driver.id,
        null,
        validatedData
      );

      return {
        success: true,
        data: driver,
      };
    } catch (error: any) {
      console.error("Create driver error:", error);
      return {
        success: false,
        error: {
          code: "CREATE_DRIVER_FAILED",
          message: "Failed to create driver",
        },
      };
    }
  }

  async getDrivers(
    page: number = 1,
    limit: number = 20,
    status?: string,
    search?: string
  ): Promise<ApiResponse> {
    try {
      // Build where clause
      const where: any = {};

      if (status) {
        where.status = status;
      }

      if (search) {
        where.OR = [
          { user: { firstName: { contains: search, mode: "insensitive" } } },
          { user: { lastName: { contains: search, mode: "insensitive" } } },
          { user: { email: { contains: search, mode: "insensitive" } } },
          { licenseNumber: { contains: search, mode: "insensitive" } },
        ];
      }

      const { skip, take } = Database.getPaginationParams(page, limit);

      const [drivers, total] = await Promise.all([
        this.prisma.driver.findMany({
          where,
          skip,
          take,
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                phoneNumber: true,
                profileImageUrl: true,
              },
            },
            vehicle: true,
            driverDocuments: {
              where: { isActive: true },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        }),
        this.prisma.driver.count({ where }),
      ]);

      return {
        success: true,
        data: drivers,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          // hasNext: page < Math.ceil(total / limit),
          // hasPrev: page > 1,
        },
      };
    } catch (error: any) {
      console.error("Get drivers error:", error);
      return {
        success: false,
        error: {
          code: "GET_DRIVERS_FAILED",
          message: "Failed to get drivers",
        },
      };
    }
  }

  async getDriverById(id: string): Promise<ApiResponse> {
    try {
      const driver = await this.prisma.driver.findUnique({
        where: { userId: id },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              phoneNumber: true,
              profileImageUrl: true,
              dateOfBirth: true,
            },
          },
          vehicle: true,
          driverDocuments: {
            where: { isActive: true },
            orderBy: { createdAt: "desc" },
          },
          trips: {
            where: {
              scheduledDate: {
                gte: new Date(),
              },
            },
            orderBy: {
              scheduledDate: "asc",
            },
            take: 10,
            include: {
              route: {
                select: {
                  id: true,
                  routeName: true,
                  routeCode: true,
                },
              },
            },
          },
        },
      });

      if (!driver) {
        return {
          success: false,
          error: {
            code: "DRIVER_NOT_FOUND",
            message: "Driver not found",
          },
        };
      }

      return {
        success: true,
        data: driver,
      };
    } catch (error: any) {
      console.error("Get driver error:", error);
      return {
        success: false,
        error: {
          code: "GET_DRIVER_FAILED",
          message: "Failed to get driver",
        },
      };
    }
  }

  async updateDriver(
    id: string,
    data: any,
    updatedBy: string
  ): Promise<ApiResponse> {
    try {
      const validatedData = updateDriverSchema.parse(data);

      const existingDriver = await this.prisma.driver.findUnique({
        where: { id },
      });

      if (!existingDriver) {
        return {
          success: false,
          error: {
            code: "DRIVER_NOT_FOUND",
            message: "Driver not found",
          },
        };
      }

      // Check if license number already exists (if being updated)
      if (
        validatedData.licenseNumber &&
        validatedData.licenseNumber !== existingDriver.licenseNumber
      ) {
        const existingLicense = await this.prisma.driver.findUnique({
          where: { licenseNumber: validatedData.licenseNumber },
        });

        if (existingLicense) {
          return {
            success: false,
            error: {
              code: "LICENSE_NUMBER_EXISTS",
              message: "License number already exists",
            },
          };
        }
      }

      const updateData: any = { ...validatedData };

      if (validatedData.licenseExpiryDate) {
        updateData.licenseExpiryDate = new Date(
          validatedData.licenseExpiryDate
        );
      }

      if (validatedData.backgroundCheckDate) {
        updateData.backgroundCheckDate = new Date(
          validatedData.backgroundCheckDate
        );
      }

      const updatedDriver = await this.prisma.driver.update({
        where: { id },
        data: updateData,
      });

      // Create audit log
      await Database.createAuditLog(
        updatedBy,
        "DRIVER_UPDATED",
        "driver",
        id,
        existingDriver,
        validatedData
      );

      return {
        success: true,
        data: updatedDriver,
      };
    } catch (error: any) {
      console.error("Update driver error:", error);
      return {
        success: false,
        error: {
          code: "UPDATE_DRIVER_FAILED",
          message: "Failed to update driver",
        },
      };
    }
  }

  // Vehicle Management
  async createVehicle(data: any, createdBy: string): Promise<ApiResponse> {
    try {
      const validatedData = createVehicleSchema.parse(data);

      // Check if registration number already exists
      const existingVehicle = await this.prisma.vehicle.findUnique({
        where: { registrationNumber: validatedData.registrationNumber },
      });

      if (existingVehicle) {
        return {
          success: false,
          error: {
            code: "REGISTRATION_NUMBER_EXISTS",
            message: "Registration number already exists",
          },
        };
      }

      const vehicle = await this.prisma.vehicle.create({
        data: {
          registrationNumber: validatedData.registrationNumber,
          make: validatedData.make,
          model: validatedData.model,
          year: validatedData.year,
          capacity: validatedData.capacity,
          color: validatedData.color,
          insurancePolicyNumber: validatedData.insurancePolicyNumber,
          insuranceExpiryDate: new Date(validatedData.insuranceExpiryDate),
          lastMaintenanceDate: validatedData.lastMaintenanceDate
            ? new Date(validatedData.lastMaintenanceDate)
            : null,
          nextMaintenanceDate: validatedData.nextMaintenanceDate
            ? new Date(validatedData.nextMaintenanceDate)
            : null,
        },
      });

      // Create audit log
      await Database.createAuditLog(
        createdBy,
        "VEHICLE_CREATED",
        "vehicle",
        vehicle.id,
        null,
        validatedData
      );

      return {
        success: true,
        data: vehicle,
      };
    } catch (error: any) {
      console.error("Create vehicle error:", error);
      return {
        success: false,
        error: {
          code: "CREATE_VEHICLE_FAILED",
          message: "Failed to create vehicle",
        },
      };
    }
  }

  async getVehicles(
    page: number = 1,
    limit: number = 20,
    search?: string
  ): Promise<ApiResponse> {
    try {
      // Build where clause
      const where: any = { isActive: true };

      if (search) {
        where.OR = [
          { registrationNumber: { contains: search, mode: "insensitive" } },
          { make: { contains: search, mode: "insensitive" } },
          { model: { contains: search, mode: "insensitive" } },
        ];
      }

      const { skip, take } = Database.getPaginationParams(page, limit);

      const [vehicles, total] = await Promise.all([
        this.prisma.vehicle.findMany({
          where,
          skip,
          take,
          include: {
            drivers: {
              where: { isActive: true },
              include: {
                user: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                  },
                },
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        }),
        this.prisma.vehicle.count({ where }),
      ]);

      return {
        success: true,
        data: vehicles,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          // hasNext: page < Math.ceil(total / limit),
          // hasPrev: page > 1,
        },
      };
    } catch (error: any) {
      console.error("Get vehicles error:", error);
      return {
        success: false,
        error: {
          code: "GET_VEHICLES_FAILED",
          message: "Failed to get vehicles",
        },
      };
    }
  }

  async getVehicleById(id: string): Promise<ApiResponse> {
    try {
      const vehicle = await this.prisma.vehicle.findUnique({
        where: { id },
        include: {
          drivers: {
            where: { isActive: true },
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
      });

      if (!vehicle) {
        return {
          success: false,
          error: {
            code: "VEHICLE_NOT_FOUND",
            message: "Vehicle not found",
          },
        };
      }

      return {
        success: true,
        data: vehicle,
      };
    } catch (error: any) {
      console.error("Get vehicle error:", error);
      return {
        success: false,
        error: {
          code: "GET_VEHICLE_FAILED",
          message: "Failed to get vehicle",
        },
      };
    }
  }

  async assignVehicleToDriver(
    driverId: string,
    vehicleId: string,
    updatedBy: string
  ): Promise<ApiResponse> {
    try {
      const driver = await this.prisma.driver.findUnique({
        where: { id: driverId },
      });

      if (!driver) {
        return {
          success: false,
          error: {
            code: "DRIVER_NOT_FOUND",
            message: "Driver not found",
          },
        };
      }

      const vehicle = await this.prisma.vehicle.findUnique({
        where: { id: vehicleId },
      });

      if (!vehicle) {
        return {
          success: false,
          error: {
            code: "VEHICLE_NOT_FOUND",
            message: "Vehicle not found",
          },
        };
      }

      const updatedDriver = await this.prisma.driver.update({
        where: { id: driverId },
        data: { vehicleId },
      });

      // Create audit log
      await Database.createAuditLog(
        updatedBy,
        "VEHICLE_ASSIGNED",
        "driver",
        driverId,
        { vehicleId: driver.vehicleId },
        { vehicleId }
      );

      return {
        success: true,
        data: updatedDriver,
      };
    } catch (error: any) {
      console.error("Assign vehicle error:", error);
      return {
        success: false,
        error: {
          code: "ASSIGN_VEHICLE_FAILED",
          message: "Failed to assign vehicle",
        },
      };
    }
  }

  // Document Management
  async uploadDriverDocument(
    driverId: string,
    data: any,
    uploadedBy: string
  ): Promise<ApiResponse> {
    try {
      const validatedData = uploadDriverDocumentSchema.parse(data);

      const driver = await this.prisma.driver.findUnique({
        where: { id: driverId },
      });

      if (!driver) {
        return {
          success: false,
          error: {
            code: "DRIVER_NOT_FOUND",
            message: "Driver not found",
          },
        };
      }

      const document = await this.prisma.driverDocument.create({
        data: {
          driverId,
          documentType: validatedData.documentType,
          documentUrl: validatedData.documentUrl,
          expiryDate: validatedData.expiryDate
            ? new Date(validatedData.expiryDate)
            : null,
          verifiedBy: uploadedBy,
        },
      });

      // Create audit log
      await Database.createAuditLog(
        uploadedBy,
        "DRIVER_DOCUMENT_UPLOADED",
        "driver_document",
        document.id,
        null,
        validatedData
      );

      return {
        success: true,
        data: document,
      };
    } catch (error: any) {
      console.error("Upload document error:", error);
      return {
        success: false,
        error: {
          code: "UPLOAD_DOCUMENT_FAILED",
          message: "Failed to upload document",
        },
      };
    }
  }

  // Statistics
  async getDriverStats(): Promise<ApiResponse> {
    try {
      const [
        totalDrivers,
        activeDrivers,
        availableDrivers,
        onTripDrivers,
        suspendedDrivers,
      ] = await Promise.all([
        this.prisma.driver.count(),
        this.prisma.driver.count({ where: { isActive: true } }),
        this.prisma.driver.count({ where: { status: "AVAILABLE" } }),
        this.prisma.driver.count({ where: { status: "ON_TRIP" } }),
        this.prisma.driver.count({ where: { status: "SUSPENDED" } }),
      ]);

      return {
        success: true,
        data: {
          totalDrivers,
          activeDrivers,
          availableDrivers,
          onTripDrivers,
          suspendedDrivers,
        },
      };
    } catch (error: any) {
      console.error("Get driver stats error:", error);
      return {
        success: false,
        error: {
          code: "GET_DRIVER_STATS_FAILED",
          message: "Failed to get driver statistics",
        },
      };
    }
  }
}

export default DriverService;
