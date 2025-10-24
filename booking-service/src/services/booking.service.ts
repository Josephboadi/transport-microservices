// ============================================================================
// BOOKING SERVICE
// ============================================================================

import {
  ApiResponse,
  Database,
  Utils,
  bookingQuerySchema,
  cancelBookingSchema,
  createBookingSchema,
  rateBookingSchema,
  verifyPassengerSchema,
} from "@josephboadi/transport-shared";

export class BookingService {
  private prisma = Database.getInstance();

  // Booking Management
  async createBooking(data: any, userId: string): Promise<ApiResponse> {
    try {
      const validatedData = createBookingSchema.parse(data);

      // Check if trip exists and is valid for booking
      const trip = await this.prisma.trip.findUnique({
        where: { id: validatedData.tripId },
        include: {
          route: true,
          _count: {
            select: {
              bookings: {
                where: {
                  bookingStatus: {
                    in: ["CONFIRMED", "BOARDED"],
                  },
                },
              },
            },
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

      if (trip.status !== "SCHEDULED") {
        return {
          success: false,
          error: {
            code: "TRIP_NOT_AVAILABLE",
            message: "Trip is not available for booking",
          },
        };
      }

      // Check if there are available seats
      const currentBookings = trip._count.bookings;
      if (currentBookings >= trip.availableSeats) {
        return {
          success: false,
          error: {
            code: "NO_AVAILABLE_SEATS",
            message: "No available seats on this trip",
          },
        };
      }

      // Check if user already has a booking for this trip
      const existingBooking = await this.prisma.booking.findFirst({
        where: {
          tripId: validatedData.tripId,
          userId,
          bookingStatus: {
            in: ["CONFIRMED", "BOARDED"],
          },
        },
      });

      if (existingBooking) {
        return {
          success: false,
          error: {
            code: "BOOKING_ALREADY_EXISTS",
            message: "You already have a booking for this trip",
          },
        };
      }

      // Generate verification code and QR code
      const verificationCode = Utils.generateVerificationCode();
      const qrCodeData = this.generateQRCodeData(verificationCode);

      // Calculate price based on route pricing
      const price = await this.calculateBookingPrice(
        validatedData.tripId,
        validatedData.pickupLocationId,
        validatedData.dropoffLocationId
      );

      const booking = await this.prisma.$transaction(async (tx) => {
        const newBooking = await tx.booking.create({
          data: {
            tripId: validatedData.tripId,
            userId,
            pickupLocationId: validatedData.pickupLocationId,
            dropoffLocationId: validatedData.dropoffLocationId,
            verificationCode,
            qrCodeData,
            price,
            specialRequirements: validatedData.specialRequirements || [],
          },
          include: {
            trip: {
              include: {
                route: {
                  select: {
                    routeName: true,
                    routeCode: true,
                  },
                },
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
        });

        // Update trip passenger count
        await tx.trip.update({
          where: { id: validatedData.tripId },
          data: {
            passengerCount: {
              increment: 1,
            },
          },
        });

        return newBooking;
      });

      // Create audit log
      await Database.createAuditLog(
        userId,
        "BOOKING_CREATED",
        "booking",
        booking.id,
        null,
        validatedData
      );

      return {
        success: true,
        data: booking,
      };
    } catch (error: any) {
      console.error("Create booking error:", error);
      return {
        success: false,
        error: {
          code: "CREATE_BOOKING_FAILED",
          message: "Failed to create booking",
        },
      };
    }
  }

  async getBookings(page: number = 1, limit: number = 20, filters?: any) {
    try {
      const validatedFilters = bookingQuerySchema.parse(filters || {});
      const { skip, take } = Database.getPaginationParams(page, limit);

      // Build where clause
      const where: any = {};

      if (validatedFilters.userId) {
        where.userId = validatedFilters.userId;
      }

      if (validatedFilters.tripId) {
        where.tripId = validatedFilters.tripId;
      }

      if (validatedFilters.status) {
        where.bookingStatus = validatedFilters.status;
      }

      if (validatedFilters.dateFrom) {
        where.createdAt = {
          ...where.createdAt,
          gte: new Date(validatedFilters.dateFrom),
        };
      }

      if (validatedFilters.dateTo) {
        where.createdAt = {
          ...where.createdAt,
          lte: new Date(validatedFilters.dateTo),
        };
      }

      const [bookings, total] = await Promise.all([
        this.prisma.booking.findMany({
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
              },
            },
            trip: {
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
          orderBy: {
            createdAt: "desc",
          },
        }),
        this.prisma.booking.count({ where }),
      ]);

      return {
        success: true,
        data: bookings,
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
          hasNext: page < Math.ceil(total / limit),
          hasPrev: page > 1,
        },
      };
    } catch (error: any) {
      console.error("Get bookings error:", error);
      return {
        success: false,
        error: {
          code: "GET_BOOKINGS_FAILED",
          message: "Failed to get bookings",
        },
      };
    }
  }

  async getBookingById(id: string): Promise<ApiResponse> {
    try {
      const booking = await this.prisma.booking.findUnique({
        where: { id },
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
          trip: {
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
                      phoneNumber: true,
                    },
                  },
                  vehicle: {
                    select: {
                      registrationNumber: true,
                      make: true,
                      model: true,
                      color: true,
                    },
                  },
                },
              },
            },
          },
          pickupLocation: {
            select: {
              id: true,
              name: true,
              address: true,
              latitude: true,
              longitude: true,
            },
          },
          dropoffLocation: {
            select: {
              id: true,
              name: true,
              address: true,
              latitude: true,
              longitude: true,
            },
          },
        },
      });

      if (!booking) {
        return {
          success: false,
          error: {
            code: "BOOKING_NOT_FOUND",
            message: "Booking not found",
          },
        };
      }

      return {
        success: true,
        data: booking,
      };
    } catch (error: any) {
      console.error("Get booking error:", error);
      return {
        success: false,
        error: {
          code: "GET_BOOKING_FAILED",
          message: "Failed to get booking",
        },
      };
    }
  }

  async cancelBooking(
    id: string,
    data: any,
    userId: string
  ): Promise<ApiResponse> {
    try {
      const validatedData = cancelBookingSchema.parse(data);

      const existingBooking = await this.prisma.booking.findUnique({
        where: { id },
        include: {
          trip: true,
        },
      });

      if (!existingBooking) {
        return {
          success: false,
          error: {
            code: "BOOKING_NOT_FOUND",
            message: "Booking not found",
          },
        };
      }

      // Check if booking can be cancelled
      if (existingBooking.bookingStatus === "COMPLETED") {
        return {
          success: false,
          error: {
            code: "BOOKING_ALREADY_COMPLETED",
            message: "Cannot cancel a completed booking",
          },
        };
      }

      if (existingBooking.bookingStatus === "CANCELLED") {
        return {
          success: false,
          error: {
            code: "BOOKING_ALREADY_CANCELLED",
            message: "Booking is already cancelled",
          },
        };
      }

      // Check if trip is in progress
      if (existingBooking.trip.status === "IN_PROGRESS") {
        return {
          success: false,
          error: {
            code: "TRIP_IN_PROGRESS",
            message: "Cannot cancel booking for trip in progress",
          },
        };
      }

      const updatedBooking = await this.prisma.$transaction(async (tx) => {
        // Update booking status
        const booking = await tx.booking.update({
          where: { id },
          data: {
            bookingStatus: "CANCELLED",
            cancellationReason: validatedData.cancellationReason,
          },
        });

        // Update trip passenger count
        await tx.trip.update({
          where: { id: existingBooking.tripId },
          data: {
            passengerCount: {
              decrement: 1,
            },
          },
        });

        return booking;
      });

      // Create audit log
      await Database.createAuditLog(
        userId,
        "BOOKING_CANCELLED",
        "booking",
        id,
        { status: existingBooking.bookingStatus },
        { status: "CANCELLED", reason: validatedData.cancellationReason }
      );

      return {
        success: true,
        data: updatedBooking,
      };
    } catch (error: any) {
      console.error("Cancel booking error:", error);
      return {
        success: false,
        error: {
          code: "CANCEL_BOOKING_FAILED",
          message: "Failed to cancel booking",
        },
      };
    }
  }

  async verifyPassenger(
    verificationCode: string,
    action: string,
    verifiedBy?: string
  ): Promise<ApiResponse> {
    try {
      const validatedData = verifyPassengerSchema.parse({
        verificationCode,
        action,
      });

      const booking = await this.prisma.booking.findUnique({
        where: { verificationCode: validatedData.verificationCode },
        include: {
          trip: true,
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      });

      if (!booking) {
        return {
          success: false,
          error: {
            code: "INVALID_VERIFICATION_CODE",
            message: "Invalid verification code",
          },
        };
      }

      if (booking.bookingStatus === "CANCELLED") {
        return {
          success: false,
          error: {
            code: "BOOKING_CANCELLED",
            message: "Booking has been cancelled",
          },
        };
      }

      let updateData: any = {};
      let auditAction = "";

      switch (validatedData.action) {
        case "BOARD":
          if (booking.bookingStatus === "BOARDED") {
            return {
              success: false,
              error: {
                code: "PASSENGER_ALREADY_BOARDED",
                message: "Passenger has already boarded",
              },
            };
          }
          updateData = {
            bookingStatus: "BOARDED",
            boardedAt: new Date(),
          };
          auditAction = "PASSENGER_BOARDED";
          break;
        case "VERIFY_ONLY":
          // No status change, just verification
          auditAction = "PASSENGER_VERIFIED";
          break;
        default:
          return {
            success: false,
            error: {
              code: "INVALID_ACTION",
              message: "Invalid verification action",
            },
          };
      }

      const updatedBooking = await this.prisma.booking.update({
        where: { id: booking.id },
        data: updateData,
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
          trip: {
            select: {
              id: true,
              tripCode: true,
              status: true,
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
      });

      // Create audit log
      await Database.createAuditLog(
        verifiedBy || "system",
        auditAction,
        "booking",
        booking.id,
        { status: booking.bookingStatus },
        { status: updatedBooking.bookingStatus }
      );

      return {
        success: true,
        data: updatedBooking,
      };
    } catch (error: any) {
      console.error("Verify passenger error:", error);
      return {
        success: false,
        error: {
          code: "VERIFY_PASSENGER_FAILED",
          message: "Failed to verify passenger",
        },
      };
    }
  }

  async rateBooking(
    id: string,
    data: any,
    userId: string
  ): Promise<ApiResponse> {
    try {
      const validatedData = rateBookingSchema.parse(data);

      const existingBooking = await this.prisma.booking.findUnique({
        where: { id },
      });

      if (!existingBooking) {
        return {
          success: false,
          error: {
            code: "BOOKING_NOT_FOUND",
            message: "Booking not found",
          },
        };
      }

      if (existingBooking.userId !== userId) {
        return {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "You can only rate your own bookings",
          },
        };
      }

      if (existingBooking.bookingStatus !== "COMPLETED") {
        return {
          success: false,
          error: {
            code: "BOOKING_NOT_COMPLETED",
            message: "You can only rate completed bookings",
          },
        };
      }

      if (existingBooking.rating) {
        return {
          success: false,
          error: {
            code: "BOOKING_ALREADY_RATED",
            message: "You have already rated this booking",
          },
        };
      }

      const updatedBooking = await this.prisma.booking.update({
        where: { id },
        data: {
          rating: validatedData.rating,
          feedback: validatedData.feedback,
        },
      });

      // Create audit log
      await Database.createAuditLog(
        userId,
        "BOOKING_RATED",
        "booking",
        id,
        null,
        { rating: validatedData.rating, feedback: validatedData.feedback }
      );

      return {
        success: true,
        data: updatedBooking,
      };
    } catch (error: any) {
      console.error("Rate booking error:", error);
      return {
        success: false,
        error: {
          code: "RATE_BOOKING_FAILED",
          message: "Failed to rate booking",
        },
      };
    }
  }

  // Helper methods
  private generateQRCodeData(verificationCode: string): string {
    // In a real implementation, this would generate an actual QR code image
    // For now, return a base64 encoded placeholder
    return `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==${verificationCode}`;
  }

  private async calculateBookingPrice(
    tripId: string,
    pickupLocationId: string,
    dropoffLocationId: string
  ): Promise<number> {
    try {
      const trip = await this.prisma.trip.findUnique({
        where: { id: tripId },
        include: {
          route: true,
        },
      });

      if (!trip) {
        throw new Error("Trip not found");
      }

      // For now, use the base price. In a real implementation, this would calculate
      // based on distance, number of stops, etc.
      return Number(trip.route.basePrice);
    } catch (error) {
      console.error("Calculate booking price error:", error);
      return 0;
    }
  }

  // Statistics
  async getBookingStats(): Promise<ApiResponse> {
    try {
      const [
        totalBookings,
        confirmedBookings,
        boardedBookings,
        completedBookings,
        cancelledBookings,
      ] = await Promise.all([
        this.prisma.booking.count(),
        this.prisma.booking.count({ where: { bookingStatus: "CONFIRMED" } }),
        this.prisma.booking.count({ where: { bookingStatus: "BOARDED" } }),
        this.prisma.booking.count({ where: { bookingStatus: "COMPLETED" } }),
        this.prisma.booking.count({ where: { bookingStatus: "CANCELLED" } }),
      ]);

      return {
        success: true,
        data: {
          totalBookings,
          confirmedBookings,
          boardedBookings,
          completedBookings,
          cancelledBookings,
        },
      };
    } catch (error: any) {
      console.error("Get booking stats error:", error);
      return {
        success: false,
        error: {
          code: "GET_BOOKING_STATS_FAILED",
          message: "Failed to get booking statistics",
        },
      };
    }
  }

  async getBookingsByUser(
    userId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<ApiResponse> {
    try {
      const { skip, take } = Database.getPaginationParams(page, limit);

      const [bookings, total] = await Promise.all([
        this.prisma.booking.findMany({
          where: { userId },
          skip,
          take,
          include: {
            trip: {
              include: {
                route: {
                  select: {
                    routeName: true,
                    routeCode: true,
                  },
                },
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
          orderBy: {
            createdAt: "desc",
          },
        }),
        this.prisma.booking.count({ where: { userId } }),
      ]);

      return {
        success: true,
        data: {
          bookings,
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
      console.error("Get bookings by user error:", error);
      return {
        success: false,
        error: {
          code: "GET_BOOKINGS_BY_USER_FAILED",
          message: "Failed to get bookings by user",
        },
      };
    }
  }
}

export default BookingService;
