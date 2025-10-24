// ============================================================================
// LOCATION SERVICE
// ============================================================================

import {
  ApiResponse,
  createLocationSchema,
  Database,
  locationQuerySchema,
  updateLocationSchema,
  Utils,
} from "@josephboadi/transport-shared";

export class LocationService {
  private prisma = Database.getInstance();

  // Location Management
  async createLocation(data: any, createdBy: string): Promise<ApiResponse> {
    try {
      const validatedData = createLocationSchema.parse(data);

      const location = await this.prisma.location.create({
        data: {
          name: validatedData.name,
          address: validatedData.address,
          latitude: validatedData.latitude,
          longitude: validatedData.longitude,
          locationType: validatedData.locationType,
          facilities: validatedData.facilities || [],
          operatingHours: validatedData.operatingHours || "",
          createdBy,
        },
      });

      // Create audit log
      await Database.createAuditLog(
        createdBy,
        "LOCATION_CREATED",
        "location",
        location.id,
        null,
        validatedData
      );

      return {
        success: true,
        data: location,
      };
    } catch (error: any) {
      console.error("Create location error:", error);
      return {
        success: false,
        error: {
          code: "CREATE_LOCATION_FAILED",
          message: "Failed to create location",
        },
      };
    }
  }

  async getLocations(
    page: number = 1,
    limit: number = 20,
    filters?: any
  ): Promise<ApiResponse> {
    try {
      const validatedFilters = locationQuerySchema.parse(filters || {});
      const { skip, take } = Database.getPaginationParams(page, limit);

      // Build where clause
      const where: any = {};

      if (validatedFilters.locationType) {
        where.locationType = validatedFilters.locationType;
      }

      if (validatedFilters.isActive !== undefined) {
        where.isActive = validatedFilters.isActive;
      }

      if (validatedFilters.search) {
        where.OR = [
          { name: { contains: validatedFilters.search, mode: "insensitive" } },
          {
            address: { contains: validatedFilters.search, mode: "insensitive" },
          },
        ];
      }

      // Geospatial search
      if (
        validatedFilters.latitude &&
        validatedFilters.longitude &&
        validatedFilters.radiusKm
      ) {
        // Get all locations and filter by distance (simplified approach)
        // In production, you'd use PostGIS for better performance
        const allLocations = await this.prisma.location.findMany({
          where,
          include: {
            creator: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        });

        const locationsWithinRadius = allLocations.filter((location) => {
          const distance = Utils.calculateDistance(
            validatedFilters.latitude!,
            validatedFilters.longitude!,
            parseFloat(location.latitude.toString()),
            parseFloat(location.longitude.toString())
          );
          return distance <= validatedFilters.radiusKm!;
        });

        // Apply pagination
        const startIndex = skip;
        const endIndex = skip + take;
        const paginatedLocations = locationsWithinRadius.slice(
          startIndex,
          endIndex
        );

        return {
          success: true,
          data: {
            locations: paginatedLocations,
            meta: {
              page,
              limit,
              total: locationsWithinRadius.length,
              totalPages: Math.ceil(locationsWithinRadius.length / limit),
              hasNext: page < Math.ceil(locationsWithinRadius.length / limit),
              hasPrev: page > 1,
            },
          },
        };
      }

      const [locations, total] = await Promise.all([
        this.prisma.location.findMany({
          where,
          skip,
          take,
          include: {
            creator: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        }),
        this.prisma.location.count({ where }),
      ]);

      return {
        success: true,
        data: {
          locations,
          meta: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
            hasNext: page < Math.ceil(total / limit),
            hasPrev: page > 1,
          },
        },
      };
    } catch (error: any) {
      console.error("Get locations error:", error);
      return {
        success: false,
        error: {
          code: "GET_LOCATIONS_FAILED",
          message: "Failed to get locations",
        },
      };
    }
  }

  async getLocationById(id: string): Promise<ApiResponse> {
    try {
      // const location = await this.prisma.location.findUnique({
      //   where: { id },
      //   include: {
      //     creator: {
      //       select: {
      //         id: true,
      //         firstName: true,
      //         lastName: true,
      //         email: true,
      //       },
      //     },
      //     pickupBookings: {
      //       where: {
      //         booking: {
      //           status: {
      //             in: ["CONFIRMED", "BOARDED"],
      //           },
      //         },
      //       },
      //       take: 5,
      //       include: {
      //         booking: {
      //           select: {
      //             id: true,
      //             verificationCode: true,
      //             price: true,
      //             bookingStatus: true,
      //             user: {
      //               select: {
      //                 id: true,
      //                 firstName: true,
      //                 lastName: true,
      //               },
      //             },
      //           },
      //         },
      //       },
      //     },
      //     dropoffBookings: {
      //       where: {
      //         booking: {
      //           status: {
      //             in: ["CONFIRMED", "BOARDED"],
      //           },
      //         },
      //       },
      //       take: 5,
      //       include: {
      //         booking: {
      //           select: {
      //             id: true,
      //             verificationCode: true,
      //             price: true,
      //             bookingStatus: true,
      //             user: {
      //               select: {
      //                 id: true,
      //                 firstName: true,
      //                 lastName: true,
      //               },
      //             },
      //           },
      //         },
      //       },
      //     },
      //   },
      // } as any);

      const location = await this.prisma.location.findUnique({
        where: { id },
        include: {
          creator: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
            },
          },
          pickupBookings: {
            where: {
              bookingStatus: { in: ["CONFIRMED", "BOARDED"] },
            },
            take: 5,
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
          dropoffBookings: {
            where: {
              bookingStatus: { in: ["CONFIRMED", "BOARDED"] },
            },
            take: 5,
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

      if (!location) {
        return {
          success: false,
          error: {
            code: "LOCATION_NOT_FOUND",
            message: "Location not found",
          },
        };
      }

      return {
        success: true,
        data: location,
      };
    } catch (error: any) {
      console.error("Get location error:", error);
      return {
        success: false,
        error: {
          code: "GET_LOCATION_FAILED",
          message: "Failed to get location",
        },
      };
    }
  }

  async updateLocation(
    id: string,
    data: any,
    updatedBy: string
  ): Promise<ApiResponse> {
    try {
      const validatedData = updateLocationSchema.parse(data);

      const existingLocation = await this.prisma.location.findUnique({
        where: { id },
      });

      if (!existingLocation) {
        return {
          success: false,
          error: {
            code: "LOCATION_NOT_FOUND",
            message: "Location not found",
          },
        };
      }

      const updatedLocation = await this.prisma.location.update({
        where: { id },
        data: validatedData,
      });

      // Create audit log
      await Database.createAuditLog(
        updatedBy,
        "LOCATION_UPDATED",
        "location",
        id,
        existingLocation,
        validatedData
      );

      return {
        success: true,
        data: updatedLocation,
      };
    } catch (error: any) {
      console.error("Update location error:", error);
      return {
        success: false,
        error: {
          code: "UPDATE_LOCATION_FAILED",
          message: "Failed to update location",
        },
      };
    }
  }

  async deleteLocation(id: string, deletedBy: string): Promise<ApiResponse> {
    try {
      const existingLocation = await this.prisma.location.findUnique({
        where: { id },
      });

      if (!existingLocation) {
        return {
          success: false,
          error: {
            code: "LOCATION_NOT_FOUND",
            message: "Location not found",
          },
        };
      }

      // Check if location is being used in active routes or bookings
      const [routeCount, bookingCount] = await Promise.all([
        this.prisma.routeLocation.count({
          where: {
            OR: [{ pickupId: id }, { dropoffId: id }],
          },
        }),
        this.prisma.booking.count({
          where: {
            OR: [{ pickupLocationId: id }, { dropoffLocationId: id }],
            bookingStatus: {
              in: ["CONFIRMED", "BOARDED"],
            },
          },
        }),
      ]);

      if (routeCount > 0 || bookingCount > 0) {
        return {
          success: false,
          error: {
            code: "LOCATION_IN_USE",
            message:
              "Cannot delete location that is being used in active routes or bookings",
          },
        };
      }

      // Soft delete
      await Database.softDelete("location", id, deletedBy);

      // Create audit log
      await Database.createAuditLog(
        deletedBy,
        "LOCATION_DELETED",
        "location",
        id,
        existingLocation,
        null
      );

      return {
        success: true,
        data: { message: "Location deleted successfully" },
      };
    } catch (error: any) {
      console.error("Delete location error:", error);
      return {
        success: false,
        error: {
          code: "DELETE_LOCATION_FAILED",
          message: "Failed to delete location",
        },
      };
    }
  }

  // Location Search and Discovery
  async searchNearbyLocations(
    latitude: number,
    longitude: number,
    radiusKm: number = 10,
    locationType?: string
  ): Promise<ApiResponse> {
    try {
      const allLocations = await this.prisma.location.findMany({
        where: {
          isActive: true,
          ...(locationType && { locationType }),
        },
        include: {
          creator: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      } as any);

      const nearbyLocations = allLocations
        .map((location) => ({
          ...location,
          distance: Utils.calculateDistance(
            latitude,
            longitude,
            parseFloat(location.latitude.toString()),
            parseFloat(location.longitude.toString())
          ),
        }))
        .filter((location) => location.distance <= radiusKm)
        .sort((a, b) => a.distance - b.distance);

      return {
        success: true,
        data: {
          locations: nearbyLocations,
          searchCenter: { latitude, longitude },
          radius: radiusKm,
        },
      };
    } catch (error: any) {
      console.error("Search nearby locations error:", error);
      return {
        success: false,
        error: {
          code: "SEARCH_NEARBY_LOCATIONS_FAILED",
          message: "Failed to search nearby locations",
        },
      };
    }
  }

  async getLocationTypes(): Promise<ApiResponse> {
    try {
      const locationTypes = await this.prisma.location.groupBy({
        by: ["locationType"],
        _count: {
          locationType: true,
        },
        where: {
          isActive: true,
        },
      });

      return {
        success: true,
        data: {
          types: locationTypes.map((item) => ({
            type: item.locationType,
            count: item._count.locationType,
          })),
        },
      };
    } catch (error: any) {
      console.error("Get location types error:", error);
      return {
        success: false,
        error: {
          code: "GET_LOCATION_TYPES_FAILED",
          message: "Failed to get location types",
        },
      };
    }
  }

  // Statistics
  async getLocationStats(): Promise<ApiResponse> {
    try {
      const [
        totalLocations,
        activeLocations,
        pickupLocations,
        dropoffLocations,
        bothTypeLocations,
      ] = await Promise.all([
        this.prisma.location.count(),
        this.prisma.location.count({ where: { isActive: true } }),
        this.prisma.location.count({ where: { locationType: "PICKUP" } }),
        this.prisma.location.count({ where: { locationType: "DROPOFF" } }),
        this.prisma.location.count({ where: { locationType: "BOTH" } }),
      ]);

      return {
        success: true,
        data: {
          totalLocations,
          activeLocations,
          pickupLocations,
          dropoffLocations,
          bothTypeLocations,
        },
      };
    } catch (error: any) {
      console.error("Get location stats error:", error);
      return {
        success: false,
        error: {
          code: "GET_LOCATION_STATS_FAILED",
          message: "Failed to get location statistics",
        },
      };
    }
  }
}

export default LocationService;
