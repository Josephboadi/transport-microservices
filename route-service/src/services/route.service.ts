// ============================================================================
// ROUTE SERVICE
// ============================================================================

import {
  ApiResponse,
  createRouteSchema,
  Database,
  routeQuerySchema,
  updateRouteSchema,
} from "@josephboadi/transport-shared";

export class RouteService {
  private prisma = Database.getInstance();

  // Route Management
  async createRoute(data: any, createdBy: string): Promise<ApiResponse> {
    try {
      const validatedData = createRouteSchema.parse(data);

      // Check if route code already exists
      const existingRoute = await this.prisma.route.findUnique({
        where: { routeCode: validatedData.routeCode },
      });

      if (existingRoute) {
        return {
          success: false,
          error: {
            code: "ROUTE_CODE_EXISTS",
            message: "Route code already exists",
          },
        };
      }

      // Create route with locations
      const route = await this.prisma.$transaction(async (tx) => {
        const newRoute = await tx.route.create({
          data: {
            routeName: validatedData.routeName,
            routeCode: validatedData.routeCode,
            description: validatedData.description,
            estimatedDurationMinutes: validatedData.estimatedDurationMinutes,
            maxCapacity: validatedData.maxCapacity,
            operatingDays: validatedData.operatingDays,
            departureTimes: validatedData.departureTimes,
            basePrice: validatedData.basePrice,
            perStopPrice: validatedData.perStopPrice,
            distanceBasedPricing: validatedData.distanceBasedPricing,
            createdBy,
          },
        });

        // Create route locations
        if (
          validatedData.pickupLocations &&
          validatedData.pickupLocations.length > 0
        ) {
          await tx.routeLocation.createMany({
            data: validatedData.pickupLocations.map((location: any) => ({
              routeId: newRoute.id,
              pickupId: location.locationId,
              sequenceOrder: location.sequenceOrder,
              locationType: location.locationType,
              estimatedArrival: location.estimatedArrival,
            })),
          });
        }

        if (
          validatedData.dropoffLocations &&
          validatedData.dropoffLocations.length > 0
        ) {
          await tx.routeLocation.createMany({
            data: validatedData.dropoffLocations.map((location: any) => ({
              routeId: newRoute.id,
              dropoffId: location.locationId,
              sequenceOrder: location.sequenceOrder,
              locationType: location.locationType,
              estimatedArrival: location.estimatedArrival,
            })),
          });
        }

        return newRoute;
      });

      // Create audit log
      await Database.createAuditLog(
        createdBy,
        "ROUTE_CREATED",
        "route",
        route.id,
        null,
        validatedData
      );

      return {
        success: true,
        data: route,
      };
    } catch (error: any) {
      console.error("Create route error:", error);
      return {
        success: false,
        error: {
          code: "CREATE_ROUTE_FAILED",
          message: "Failed to create route",
        },
      };
    }
  }

  async getRoutes(
    page: number = 1,
    limit: number = 20,
    filters?: any
  ): Promise<ApiResponse> {
    try {
      const validatedFilters = routeQuerySchema.parse(filters || {});
      const { skip, take } = Database.getPaginationParams(page, limit);

      // Build where clause
      const where: any = {};

      if (validatedFilters.isActive !== undefined) {
        where.isActive = validatedFilters.isActive;
      }

      if (validatedFilters.search) {
        where.OR = [
          {
            routeName: {
              contains: validatedFilters.search,
              mode: "insensitive",
            },
          },
          {
            routeCode: {
              contains: validatedFilters.search,
              mode: "insensitive",
            },
          },
          {
            description: {
              contains: validatedFilters.search,
              mode: "insensitive",
            },
          },
        ];
      }

      if (validatedFilters.operatingDay !== undefined) {
        where.operatingDays = {
          has: validatedFilters.operatingDay,
        };
      }

      const [routes, total] = await Promise.all([
        this.prisma.route.findMany({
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
            locations: {
              include: {
                pickup: {
                  select: {
                    id: true,
                    name: true,
                    address: true,
                  },
                },
                dropoff: {
                  select: {
                    id: true,
                    name: true,
                    address: true,
                  },
                },
              },
              orderBy: {
                sequenceOrder: "asc",
              },
            },
            _count: {
              select: {
                trips: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        }),
        this.prisma.route.count({ where }),
      ]);

      return {
        success: true,
        data: routes,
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
      console.error("Get routes error:", error);
      return {
        success: false,
        error: {
          code: "GET_ROUTES_FAILED",
          message: "Failed to get routes",
        },
      };
    }
  }

  async getRouteById(id: string): Promise<ApiResponse> {
    try {
      const route = await this.prisma.route.findUnique({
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
          locations: {
            include: {
              pickup: {
                select: {
                  id: true,
                  name: true,
                  address: true,
                  latitude: true,
                  longitude: true,
                },
              },
              dropoff: {
                select: {
                  id: true,
                  name: true,
                  address: true,
                  latitude: true,
                  longitude: true,
                },
              },
            },
            orderBy: {
              sequenceOrder: "asc",
            },
          },
          trips: {
            take: 10,
            orderBy: {
              scheduledDate: "desc",
            },
            include: {
              driver: {
                select: {
                  id: true,
                  user: {
                    select: {
                      firstName: true,
                      lastName: true,
                    },
                  },
                },
              },
            },
          },
        },
      });

      if (!route) {
        return {
          success: false,
          error: {
            code: "ROUTE_NOT_FOUND",
            message: "Route not found",
          },
        };
      }

      return {
        success: true,
        data: route,
      };
    } catch (error: any) {
      console.error("Get route error:", error);
      return {
        success: false,
        error: {
          code: "GET_ROUTE_FAILED",
          message: "Failed to get route",
        },
      };
    }
  }

  async updateRoute(
    id: string,
    data: any,
    updatedBy: string
  ): Promise<ApiResponse> {
    try {
      const validatedData = updateRouteSchema.parse(data);

      const existingRoute = await this.prisma.route.findUnique({
        where: { id },
      });

      if (!existingRoute) {
        return {
          success: false,
          error: {
            code: "ROUTE_NOT_FOUND",
            message: "Route not found",
          },
        };
      }

      const updatedRoute = await this.prisma.$transaction(async (tx) => {
        const route = await tx.route.update({
          where: { id },
          data: validatedData,
        });

        // Update route locations if provided
        if (validatedData.pickupLocations || validatedData.dropoffLocations) {
          // Delete existing route locations
          await tx.routeLocation.deleteMany({
            where: { routeId: id },
          });

          // Create new route locations
          if (
            validatedData.pickupLocations &&
            validatedData.pickupLocations.length > 0
          ) {
            await tx.routeLocation.createMany({
              data: validatedData.pickupLocations.map((location: any) => ({
                routeId: id,
                pickupId: location.locationId,
                sequenceOrder: location.sequenceOrder,
                locationType: location.locationType,
                estimatedArrival: location.estimatedArrival,
              })),
            });
          }

          if (
            validatedData.dropoffLocations &&
            validatedData.dropoffLocations.length > 0
          ) {
            await tx.routeLocation.createMany({
              data: validatedData.dropoffLocations.map((location: any) => ({
                routeId: id,
                dropoffId: location.locationId,
                sequenceOrder: location.sequenceOrder,
                locationType: location.locationType,
                estimatedArrival: location.estimatedArrival,
              })),
            });
          }
        }

        return route;
      });

      // Create audit log
      await Database.createAuditLog(
        updatedBy,
        "ROUTE_UPDATED",
        "route",
        id,
        existingRoute,
        validatedData
      );

      return {
        success: true,
        data: updatedRoute,
      };
    } catch (error: any) {
      console.error("Update route error:", error);
      return {
        success: false,
        error: {
          code: "UPDATE_ROUTE_FAILED",
          message: "Failed to update route",
        },
      };
    }
  }

  async deleteRoute(id: string, deletedBy: string): Promise<ApiResponse> {
    try {
      const existingRoute = await this.prisma.route.findUnique({
        where: { id },
      });

      if (!existingRoute) {
        return {
          success: false,
          error: {
            code: "ROUTE_NOT_FOUND",
            message: "Route not found",
          },
        };
      }

      // Check if route has active trips
      const activeTripsCount = await this.prisma.trip.count({
        where: {
          routeId: id,
          status: {
            in: ["SCHEDULED", "READY_FOR_BOARDING", "BOARDING", "IN_PROGRESS"],
          },
        },
      });

      if (activeTripsCount > 0) {
        return {
          success: false,
          error: {
            code: "ROUTE_HAS_ACTIVE_TRIPS",
            message: "Cannot delete route with active trips",
          },
        };
      }

      // Soft delete
      await Database.softDelete("route", id, deletedBy);

      // Create audit log
      await Database.createAuditLog(
        deletedBy,
        "ROUTE_DELETED",
        "route",
        id,
        existingRoute,
        null
      );

      return {
        success: true,
        data: { message: "Route deleted successfully" },
      };
    } catch (error: any) {
      console.error("Delete route error:", error);
      return {
        success: false,
        error: {
          code: "DELETE_ROUTE_FAILED",
          message: "Failed to delete route",
        },
      };
    }
  }

  // Route Search and Discovery
  async searchRoutesByLocations(
    pickupLocationId: string,
    dropoffLocationId: string
  ): Promise<ApiResponse> {
    try {
      const routes = await this.prisma.route.findMany({
        where: {
          isActive: true,
          locations: {
            some: {
              OR: [
                { pickupId: pickupLocationId },
                { dropoffId: dropoffLocationId },
              ],
            },
          },
        },
        include: {
          locations: {
            include: {
              pickup: {
                select: {
                  id: true,
                  name: true,
                  address: true,
                },
              },
              dropoff: {
                select: {
                  id: true,
                  name: true,
                  address: true,
                },
              },
            },
            orderBy: {
              sequenceOrder: "asc",
            },
          },
          _count: {
            select: {
              trips: {
                where: {
                  scheduledDate: {
                    gte: new Date(),
                  },
                },
              },
            },
          },
        },
      });

      // Filter routes that have both pickup and dropoff locations
      const validRoutes = routes.filter((route) => {
        const pickupLocations = route.locations
          .filter((loc) => loc.pickupId)
          .map((loc) => loc.pickupId);
        const dropoffLocations = route.locations
          .filter((loc) => loc.dropoffId)
          .map((loc) => loc.dropoffId);

        return (
          pickupLocations.includes(pickupLocationId) &&
          dropoffLocations.includes(dropoffLocationId)
        );
      });

      return {
        success: true,
        data: {
          routes: validRoutes,
          searchCriteria: {
            pickupLocationId,
            dropoffLocationId,
          },
        },
      };
    } catch (error: any) {
      console.error("Search routes error:", error);
      return {
        success: false,
        error: {
          code: "SEARCH_ROUTES_FAILED",
          message: "Failed to search routes",
        },
      };
    }
  }

  async getRoutesByOperatingDay(operatingDay: number): Promise<ApiResponse> {
    try {
      const routes = await this.prisma.route.findMany({
        where: {
          isActive: true,
          operatingDays: {
            has: operatingDay,
          },
        },
        include: {
          locations: {
            include: {
              pickup: {
                select: {
                  id: true,
                  name: true,
                },
              },
              dropoff: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
            orderBy: {
              sequenceOrder: "asc",
            },
          },
        },
        orderBy: {
          routeName: "asc",
        },
      });

      return {
        success: true,
        data: {
          routes,
          operatingDay,
        },
      };
    } catch (error: any) {
      console.error("Get routes by operating day error:", error);
      return {
        success: false,
        error: {
          code: "GET_ROUTES_BY_OPERATING_DAY_FAILED",
          message: "Failed to get routes by operating day",
        },
      };
    }
  }

  // Statistics
  async getRouteStats(): Promise<ApiResponse> {
    try {
      const [totalRoutes, activeRoutes, totalTrips, activeTrips] =
        await Promise.all([
          this.prisma.route.count(),
          this.prisma.route.count({ where: { isActive: true } }),
          this.prisma.trip.count(),
          this.prisma.trip.count({
            where: {
              status: {
                in: [
                  "SCHEDULED",
                  "READY_FOR_BOARDING",
                  "BOARDING",
                  "IN_PROGRESS",
                ],
              },
            },
          }),
        ]);

      return {
        success: true,
        data: {
          totalRoutes,
          activeRoutes,
          totalTrips,
          activeTrips,
        },
      };
    } catch (error: any) {
      console.error("Get route stats error:", error);
      return {
        success: false,
        error: {
          code: "GET_ROUTE_STATS_FAILED",
          message: "Failed to get route statistics",
        },
      };
    }
  }
}

export default RouteService;
