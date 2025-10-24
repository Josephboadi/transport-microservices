// ============================================================================
// BOOKING ROUTES
// ============================================================================

import {
  bookingQuerySchema,
  cancelBookingSchema,
  createBookingSchema,
  rateBookingSchema,
} from "@josephboadi/transport-shared";
import { Router } from "express";
import BookingController from "../controllers/booking.controller";
import {
  validateQuery,
  validateRequest,
} from "../middleware/validation.middleware";

const router = Router();
const bookingController = new BookingController();

// Booking Management Routes
router.post(
  "/bookings",
  validateRequest(createBookingSchema),
  bookingController.createBooking
);
router.get(
  "/bookings",
  validateQuery(bookingQuerySchema),
  bookingController.getBookings
);
router.get("/bookings/:id", bookingController.getBookingById);
router.put(
  "/bookings/:id/cancel",
  validateRequest(cancelBookingSchema),
  bookingController.cancelBooking
);
router.put(
  "/bookings/:id/rate",
  validateRequest(rateBookingSchema),
  bookingController.rateBooking
);

// Passenger Verification Routes
router.post("/bookings/verify-passenger", bookingController.verifyPassenger);

// User-specific Routes
router.get("/users/:userId/bookings", bookingController.getUserBookings);
router.get("/bookings/my-bookings", bookingController.getMyBookings);

// Statistics Routes
router.get("/bookings/stats", bookingController.getBookingStats);

export default router;
