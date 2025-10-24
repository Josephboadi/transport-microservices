// ============================================================================
// TRIP SERVICE
// ============================================================================

import {
  ApiResponse,
  Database,
  Utils,
  dateOnlySchema,
  positiveInt,
  timeSchema,
  // createTripSchema,
  tripProgressUpdateSchema,
  tripQuerySchema,
  updateTripStatusSchema,
  uuidSchema,
} from "@josephboadi/transport-shared";
import z from "zod";

export const createTripSchema = z.object({
  routeId: uuidSchema,
  driverId: uuidSchema.optional(),
  scheduledDate: dateOnlySchema,
  departureTime: timeSchema,
  availableSeats: positiveInt.optional(),
  notes: z.string().max(1000).optional(),
});

export class TripService {
  private prisma = Database.getInstance();

  // Trip Management
  async createTrip(data: any, createdBy: string): Promise<ApiResponse> {
    try {
      const validatedData = createTripSchema.parse(data);

      // Check if route exists and is active
      const route = await this.prisma.route.findUnique({
        where: { id: validatedData.routeId },
      });

      if (!route || !route.isActive) {
        return {
          success: false,
          error: {
            code: "ROUTE_NOT_FOUND_OR_INACTIVE",
            message: "Route not found or inactive",
          },
        };
      }

      // Generate unique trip code
      const tripCode = Utils.generateTripCode();

      const trip = await this.prisma.trip.create({
        data: {
          routeId: validatedData.routeId,
          driverId: validatedData.driverId,
          tripCode,
          scheduledDate: new Date(validatedData.scheduledDate),
          departureTime: validatedData.departureTime,
          availableSeats: validatedData.availableSeats || route.maxCapacity,
          notes: validatedData.notes,
        },
        include: {
          route: {
            include: {
              locations: {
                include: {
                  pickup: true,
                  dropoff: true,
                },
                orderBy: {
                  sequenceOrder: "asc",
                },
              },
            },
          },
          driver: {
            include: {
              user: {
                select: {
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
        },
      });

      // Create audit log
      await Database.createAuditLog(
        createdBy,
        "TRIP_CREATED",
        "trip",
        trip.id,
        null,
        validatedData
      );

      return {
        success: true,
        data: trip,
      };
    } catch (error: any) {
      console.error("Create trip error:", error);
      return {
        success: false,
        error: {
          code: "CREATE_TRIP_FAILED",
          message: "Failed to create trip",
        },
      };
    }
  }

  async updateTrip(
    id: string,
    data: any,
    updatedBy: string
  ): Promise<ApiResponse> {
    try {
      const validatedData = createTripSchema.parse(data);

      // Check if trip exists
      const existingTrip = await this.prisma.trip.findUnique({
        where: { id: id },
      });

      if (!existingTrip) {
        return {
          success: false,
          error: {
            code: "TRIP_NOT_FOUND",
            message: "Trip not found",
          },
        };
      }

      const updateTrip = await this.prisma.trip.update({
        where: { id },
        data: {
          routeId: validatedData.routeId,
          driverId: validatedData.driverId,
          scheduledDate: new Date(validatedData.scheduledDate),
          departureTime: validatedData.departureTime,
          availableSeats: validatedData.availableSeats,
          notes: validatedData.notes,
        },
        include: {
          route: {
            include: {
              locations: {
                include: {
                  pickup: true,
                  dropoff: true,
                },
                orderBy: {
                  sequenceOrder: "asc",
                },
              },
            },
          },
          driver: {
            include: {
              user: {
                select: {
                  firstName: true,
                  lastName: true,
                  email: true,
                },
              },
            },
          },
        },
      });

      // Create audit log
      await Database.createAuditLog(
        updatedBy,
        "TRIP_UPDATED",
        "trip",
        id,
        null,
        validatedData
      );

      return {
        success: true,
        data: updateTrip,
      };
    } catch (error: any) {
      console.error("Update trip error:", error);
      return {
        success: false,
        error: {
          code: "UPDATE_TRIP_FAILED",
          message: "Failed to update trip",
        },
      };
    }
  }

  async getTrips(
    page: number = 1,
    limit: number = 20,
    filters?: any
  ): Promise<ApiResponse> {
    try {
      const validatedFilters = tripQuerySchema.parse(filters || {});
      const { skip, take } = Database.getPaginationParams(page, limit);

      // Build where clause
      const where: any = {};

      if (validatedFilters.routeId) {
        where.routeId = validatedFilters.routeId;
      }

      if (validatedFilters.driverId) {
        where.driverId = validatedFilters.driverId;
      }

      if (validatedFilters.status) {
        where.status = validatedFilters.status;
      }

      if (validatedFilters.scheduledDate) {
        where.scheduledDate = new Date(validatedFilters.scheduledDate);
      }

      if (validatedFilters.dateFrom) {
        where.scheduledDate = {
          ...where.scheduledDate,
          gte: new Date(validatedFilters.dateFrom),
        };
      }

      if (validatedFilters.dateTo) {
        where.scheduledDate = {
          ...where.scheduledDate,
          lte: new Date(validatedFilters.dateTo),
        };
      }

      const [trips, total] = await Promise.all([
        this.prisma.trip.findMany({
          where,
          skip,
          take,
          include: {
            route: {
              select: {
                id: true,
                routeName: true,
                routeCode: true,
                estimatedDurationMinutes: true,
              },
            },
            driver: {
              include: {
                user: {
                  select: {
                    firstName: true,
                    lastName: true,
                  },
                },
              },
            },
            ...(validatedFilters.includePassengers && {
              bookings: {
                where: {
                  bookingStatus: {
                    in: ["CONFIRMED", "BOARDED"],
                  },
                },
                include: {
                  user: {
                    select: {
                      id: true,
                      firstName: true,
                      lastName: true,
                    },
                  },
                  pickupLocation: {
                    select: {
                      id: true,
                      name: true,
                    },
                  },
                  dropoffLocation: {
                    select: {
                      id: true,
                      name: true,
                    },
                  },
                },
              },
            }),
            _count: {
              select: {
                bookings: true,
              },
            },
          },
          orderBy: {
            scheduledDate: "desc",
            // departureTime: "desc",
          },
        }),
        this.prisma.trip.count({ where }),
      ]);

      return {
        success: true,
        data: trips,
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
      console.error("Get trips error:", error);
      return {
        success: false,
        error: {
          code: "GET_TRIPS_FAILED",
          message: "Failed to get trips",
        },
      };
    }
  }

  async getTripById(id: string): Promise<ApiResponse> {
    try {
      const trip = await this.prisma.trip.findUnique({
        where: { id },
        include: {
          route: {
            include: {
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
            },
          },
          driver: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                  email: true,
                  phoneNumber: true,
                },
              },
              vehicle: {
                select: {
                  id: true,
                  registrationNumber: true,
                  make: true,
                  model: true,
                  capacity: true,
                },
              },
            },
          },
          bookings: {
            include: {
              user: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                },
              },
              pickupLocation: {
                select: {
                  id: true,
                  name: true,
                  address: true,
                },
              },
              dropoffLocation: {
                select: {
                  id: true,
                  name: true,
                  address: true,
                },
              },
            },
          },
          tripUpdates: {
            orderBy: {
              createdAt: "desc",
            },
            take: 50,
          },
        },
      });

      if (!trip) {
        return {
          success: false,
          error: {
            code: "TRIP_NOT_FOUND",
            message: "Trip not found",
          },
        };
      }

      return {
        success: true,
        data: trip,
      };
    } catch (error: any) {
      console.error("Get trip error:", error);
      return {
        success: false,
        error: {
          code: "GET_TRIP_FAILED",
          message: "Failed to get trip",
        },
      };
    }
  }

  async updateTripStatus(
    id: string,
    data: any,
    updatedBy: string
  ): Promise<ApiResponse> {
    try {
      const validatedData = updateTripStatusSchema.parse(data);

      const existingTrip = await this.prisma.trip.findUnique({
        where: { id },
      });

      if (!existingTrip) {
        return {
          success: false,
          error: {
            code: "TRIP_NOT_FOUND",
            message: "Trip not found",
          },
        };
      }

      const updatedTrip = await this.prisma.$transaction(async (tx) => {
        // Update trip status
        const trip = await tx.trip.update({
          where: { id },
          data: {
            status: validatedData.status,
            currentLocationId: validatedData.currentLocationId,
            currentLocationIndex: validatedData.currentLocationIndex,
            currentLocationStage: validatedData.currentLocationStage,
            cancellationReason: validatedData.cancellationReason,
            ...(validatedData.status === "IN_PROGRESS" && {
              startedAt: new Date(),
            }),
            ...(validatedData.status === "COMPLETED" && {
              completedAt: new Date(),
            }),
          },
        });

        // Create trip update record
        await tx.tripUpdate.create({
          data: {
            tripId: id,
            status: validatedData.status,
            locationId: validatedData.currentLocationId,
            message:
              validatedData.cancellationReason ||
              `Status updated to ${validatedData.status}`,
          },
        });

        return trip;
      });

      // Create audit log
      await Database.createAuditLog(
        updatedBy,
        "TRIP_STATUS_UPDATED",
        "trip",
        id,
        { status: existingTrip.status },
        { status: validatedData.status }
      );

      return {
        success: true,
        data: updatedTrip,
      };
    } catch (error: any) {
      console.error("Update trip status error:", error);
      return {
        success: false,
        error: {
          code: "UPDATE_TRIP_STATUS_FAILED",
          message: "Failed to update trip status",
        },
      };
    }
  }

  async updateTripProgress(
    id: string,
    data: any,
    updatedBy: string
  ): Promise<ApiResponse> {
    try {
      const validatedData = tripProgressUpdateSchema.parse(data);

      const existingTrip = await this.prisma.trip.findUnique({
        where: { id },
      });

      if (!existingTrip) {
        return {
          success: false,
          error: {
            code: "TRIP_NOT_FOUND",
            message: "Trip not found",
          },
        };
      }

      const updatedTrip = await this.prisma.$transaction(async (tx) => {
        // Update trip based on action
        let updateData: any = {};
        let statusMessage = "";

        switch (validatedData.action) {
          case "START_BOARDING":
            updateData = {
              status: "BOARDING",
              currentLocationId: validatedData.locationId,
              currentLocationStage: validatedData.locationType,
            };
            statusMessage = "Started boarding";
            break;
          case "COMPLETE_BOARDING":
            updateData = {
              status: "READY_FOR_BOARDING",
            };
            statusMessage = "Completed boarding";
            break;
          case "START_TRIP":
            updateData = {
              status: "IN_PROGRESS",
              startedAt: new Date(),
            };
            statusMessage = "Trip started";
            break;
          case "ARRIVE_AT_LOCATION":
            updateData = {
              currentLocationId: validatedData.locationId,
              currentLocationStage: validatedData.locationType,
            };
            statusMessage = "Arrived at location";
            break;
          case "COMPLETE_TRIP":
            updateData = {
              status: "COMPLETED",
              completedAt: new Date(),
            };
            statusMessage = "Trip completed";
            break;
        }

        // Update trip
        const trip = await tx.trip.update({
          where: { id },
          data: updateData,
        });

        // Create trip update record
        await tx.tripUpdate.create({
          data: {
            tripId: id,
            status: trip.status,
            locationId: validatedData.locationId,
            latitude: validatedData.latitude,
            longitude: validatedData.longitude,
            message: validatedData.message || statusMessage,
          },
        });

        // Update passenger bookings if provided
        if (
          validatedData.passengerUpdates &&
          validatedData.passengerUpdates.length > 0
        ) {
          for (const passengerUpdate of validatedData.passengerUpdates) {
            const booking = await tx.booking.findUnique({
              where: { id: passengerUpdate.bookingId },
            });

            if (booking) {
              let updateData: any = {};

              switch (passengerUpdate.action) {
                case "BOARDED":
                  updateData = {
                    bookingStatus: "BOARDED",
                    boardedAt: new Date(),
                  };
                  break;
                case "DROPPED_OFF":
                  updateData = {
                    bookingStatus: "COMPLETED",
                    droppedOffAt: new Date(),
                  };
                  break;
                case "NO_SHOW":
                  updateData = {
                    bookingStatus: "NO_SHOW",
                  };
                  break;
              }

              await tx.booking.update({
                where: { id: passengerUpdate.bookingId },
                data: updateData,
              });
            }
          }
        }

        return trip;
      });

      // Create audit log
      await Database.createAuditLog(
        updatedBy,
        "TRIP_PROGRESS_UPDATED",
        "trip",
        id,
        null,
        validatedData
      );

      return {
        success: true,
        data: updatedTrip,
      };
    } catch (error: any) {
      console.error("Update trip progress error:", error);
      return {
        success: false,
        error: {
          code: "UPDATE_TRIP_PROGRESS_FAILED",
          message: "Failed to update trip progress",
        },
      };
    }
  }

  async deleteTrip(id: string, deletedBy: string): Promise<ApiResponse> {
    try {
      const existingTrip = await this.prisma.trip.findUnique({
        where: { id },
      });

      if (!existingTrip) {
        return {
          success: false,
          error: {
            code: "TRIP_NOT_FOUND",
            message: "Trip not found",
          },
        };
      }

      // Check if trip has active bookings
      const activeBookingsCount = await this.prisma.booking.count({
        where: {
          tripId: id,
          bookingStatus: {
            in: ["CONFIRMED", "BOARDED"],
          },
        },
      });

      if (activeBookingsCount > 0) {
        return {
          success: false,
          error: {
            code: "TRIP_HAS_ACTIVE_BOOKINGS",
            message: "Cannot delete trip with active bookings",
          },
        };
      }

      // Soft delete
      await Database.softDelete("trip", id, deletedBy);

      // Create audit log
      await Database.createAuditLog(
        deletedBy,
        "TRIP_DELETED",
        "trip",
        id,
        existingTrip,
        null
      );

      return {
        success: true,
        data: { message: "Trip deleted successfully" },
      };
    } catch (error: any) {
      console.error("Delete trip error:", error);
      return {
        success: false,
        error: {
          code: "DELETE_TRIP_FAILED",
          message: "Failed to delete trip",
        },
      };
    }
  }

  // Trip Search and Discovery
  async getTripsByRoute(routeId: string, date?: string): Promise<ApiResponse> {
    try {
      const where: any = {
        routeId,
      };

      if (date) {
        where.scheduledDate = new Date(date);
      }

      const trips = await this.prisma.trip.findMany({
        where,
        include: {
          route: {
            select: {
              id: true,
              routeName: true,
              routeCode: true,
            },
          },
          driver: {
            include: {
              user: {
                select: {
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
          _count: {
            select: {
              bookings: true,
            },
          },
        },
        orderBy: {
          departureTime: "asc",
        },
      });

      return {
        success: true,
        data: {
          trips,
          routeId,
          date,
        },
      };
    } catch (error: any) {
      console.error("Get trips by route error:", error);
      return {
        success: false,
        error: {
          code: "GET_TRIPS_BY_ROUTE_FAILED",
          message: "Failed to get trips by route",
        },
      };
    }
  }

  async getTripsByDriver(
    driverId: string,
    dateFrom?: string,
    dateTo?: string
  ): Promise<ApiResponse> {
    try {
      const where: any = {
        driverId,
      };

      if (dateFrom || dateTo) {
        where.scheduledDate = {};
        if (dateFrom) {
          where.scheduledDate.gte = new Date(dateFrom);
        }
        if (dateTo) {
          where.scheduledDate.lte = new Date(dateTo);
        }
      }

      const trips = await this.prisma.trip.findMany({
        where,
        include: {
          route: {
            select: {
              id: true,
              routeName: true,
              routeCode: true,
            },
          },
          _count: {
            select: {
              bookings: true,
            },
          },
        },
        orderBy: {
          scheduledDate: "desc",
          departureTime: "desc",
        },
      });

      return {
        success: true,
        data: {
          trips,
          driverId,
        },
      };
    } catch (error: any) {
      console.error("Get trips by driver error:", error);
      return {
        success: false,
        error: {
          code: "GET_TRIPS_BY_DRIVER_FAILED",
          message: "Failed to get trips by driver",
        },
      };
    }
  }

  // Statistics
  async getTripStats(): Promise<ApiResponse> {
    try {
      const [
        totalTrips,
        scheduledTrips,
        inProgressTrips,
        completedTrips,
        cancelledTrips,
      ] = await Promise.all([
        this.prisma.trip.count(),
        this.prisma.trip.count({ where: { status: "SCHEDULED" } }),
        this.prisma.trip.count({ where: { status: "IN_PROGRESS" } }),
        this.prisma.trip.count({ where: { status: "COMPLETED" } }),
        this.prisma.trip.count({ where: { status: "CANCELLED" } }),
      ]);

      return {
        success: true,
        data: {
          totalTrips,
          scheduledTrips,
          inProgressTrips,
          completedTrips,
          cancelledTrips,
        },
      };
    } catch (error: any) {
      console.error("Get trip stats error:", error);
      return {
        success: false,
        error: {
          code: "GET_TRIP_STATS_FAILED",
          message: "Failed to get trip statistics",
        },
      };
    }
  }

  // Get current trip for user
  async getCurrentTripForUser(userId: string): Promise<ApiResponse> {
    try {
      // Find the user's current active booking
      const currentBooking = await this.prisma.booking.findFirst({
        where: {
          userId: userId,
          bookingStatus: {
            in: ["CONFIRMED", "BOARDED"],
          },
        },
        include: {
          trip: {
            include: {
              route: {
                select: {
                  id: true,
                  routeName: true,
                  routeCode: true,
                  estimatedDurationMinutes: true,
                },
              },
              driver: {
                include: {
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
        orderBy: {
          createdAt: "desc",
        },
      });

      if (!currentBooking) {
        return {
          success: true,
          data: null, // No current trip
        };
      }

      return {
        success: true,
        data: currentBooking.trip,
      };
    } catch (error: any) {
      console.error("Get current trip for user error:", error);
      return {
        success: false,
        error: {
          code: "GET_CURRENT_TRIP_FAILED",
          message: "Failed to get current trip",
        },
      };
    }
  }
}

export default TripService;
