// ============================================================================
// PAYMENT SERVICE
// ============================================================================

import {
  ApiResponse,
  Database,
  Utils,
  addPaymentMethodSchema,
  paymentQuerySchema,
  processPaymentSchema,
  refundPaymentSchema,
} from "@josephboadi/transport-shared";

// Stripe integration
import Stripe from "stripe";

class StripeService {
  private stripe: Stripe;
  private publishableKey: string;
  private prisma = Database.getInstance();

  constructor() {
    const secretKey = process.env.STRIPE_SECRET_KEY || "sk_test_demo_key";
    this.publishableKey =
      process.env.STRIPE_PUBLISHABLE_KEY || "pk_test_demo_key";
    this.stripe = new Stripe(secretKey, {
      apiVersion: "2023-10-16",
    });
  }

  async createPaymentIntent(data: {
    amount: number;
    currency: string;
    bookingId: string;
    userId: string;
    reference: string;
    metadata?: Record<string, string>;
  }): Promise<any> {
    try {
      // First, get or create a Stripe customer
      const customer = await this.getOrCreateStripeCustomer(data.userId);

      if (!customer.success) {
        return {
          success: false,
          error: "Failed to create customer",
        };
      }

      const paymentIntent = await this.stripe.paymentIntents.create({
        amount: data.amount, // Amount in cents
        currency: data.currency,
        customer: customer.customerId,
        metadata: {
          bookingId: data.bookingId,
          userId: data.userId,
          reference: data.reference,
          ...data.metadata,
        },
        automatic_payment_methods: {
          enabled: true,
        },
      });

      // Create ephemeral key for the customer
      const ephemeralKey = await this.createEphemeralKey(customer.customerId);

      console.log("Payment intent created successfully:", {
        paymentIntentId: paymentIntent.id,
        clientSecret: paymentIntent.client_secret ? "present" : "missing",
        ephemeralKey: ephemeralKey ? "present" : "missing",
      });

      return {
        success: true,
        clientSecret: paymentIntent.client_secret,
        ephemeralKey: ephemeralKey,
        paymentIntentId: paymentIntent.id,
      };
    } catch (error: any) {
      console.error("Stripe create payment intent error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async retrievePaymentIntent(paymentIntentId: string): Promise<any> {
    try {
      const paymentIntent = await this.stripe.paymentIntents.retrieve(
        paymentIntentId
      );
      return {
        success: true,
        data: paymentIntent,
      };
    } catch (error: any) {
      console.error("Stripe retrieve payment intent error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async createRefund(data: {
    paymentIntentId: string;
    amount?: number;
    reason?: string;
  }): Promise<any> {
    try {
      const refund = await this.stripe.refunds.create({
        payment_intent: data.paymentIntentId,
        amount: data.amount,
        reason:
          (data.reason as Stripe.RefundCreateParams.Reason) ||
          "requested_by_customer",
      });

      return {
        success: true,
        data: refund,
      };
    } catch (error: any) {
      console.error("Stripe refund error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  async getOrCreateStripeCustomer(userId: string): Promise<any> {
    try {
      // For now, create a simple customer ID based on user ID
      // In a production app, you'd store this in the database
      const customerId = `cus_${userId.replace(/-/g, "")}`;

      return {
        success: true,
        customerId: customerId,
      };
    } catch (error: any) {
      console.error("Create Stripe customer error:", error);
      return {
        success: false,
        error: error.message,
      };
    }
  }

  private async createEphemeralKey(customerId: string): Promise<string> {
    try {
      const ephemeralKey = await this.stripe.ephemeralKeys.create(
        { customer: customerId },
        { apiVersion: "2023-10-16" }
      );
      return ephemeralKey.secret || "";
    } catch (error) {
      console.error("Create ephemeral key error:", error);
      return "";
    }
  }
}

export class PaymentService {
  private prisma = Database.getInstance();
  private stripeService: StripeService;

  constructor() {
    this.stripeService = new StripeService();
  }

  // Payment Processing
  async processPayment(data: any, userId: string): Promise<ApiResponse> {
    try {
      const validatedData = processPaymentSchema.parse(data);

      // Check if booking exists
      const booking = await this.prisma.booking.findUnique({
        where: { id: validatedData.bookingId },
        include: {
          user: true,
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

      if (booking.userId !== userId) {
        return {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "You can only pay for your own bookings",
          },
        };
      }

      if (booking.paymentStatus === "COMPLETED") {
        return {
          success: false,
          error: {
            code: "PAYMENT_ALREADY_COMPLETED",
            message: "Payment has already been completed for this booking",
          },
        };
      }

      // Generate unique transaction reference
      const transactionId = Utils.generateBookingReference();
      const reference = `TXN_${transactionId}`;

      // Create PaymentIntent with Stripe
      const paymentIntentResponse =
        await this.stripeService.createPaymentIntent({
          amount: Math.round(validatedData.amount * 100), // Convert to cents
          currency: validatedData.currency || "usd",
          bookingId: validatedData.bookingId,
          userId: userId,
          reference,
          metadata: {
            bookingId: validatedData.bookingId,
            userId: userId,
          },
        });

      if (!paymentIntentResponse.success) {
        return {
          success: false,
          error: {
            code: "PAYMENT_INITIALIZATION_FAILED",
            message: "Failed to create payment intent",
          },
        };
      }

      // Check if payment already exists for this booking
      const existingPayment = await this.prisma.payment.findFirst({
        where: { bookingId: validatedData.bookingId },
      });

      if (existingPayment) {
        // If payment exists but is pending, return the existing payment intent data
        if (existingPayment.paymentStatus === "PENDING") {
          const gatewayResponse = JSON.parse(
            (existingPayment.paymentGatewayResponse as string) || "{}"
          );

          console.log(
            "Returning existing pending payment:",
            existingPayment.id
          );

          return {
            success: true,
            data: {
              payment: existingPayment,
              clientSecret: gatewayResponse.clientSecret,
              ephemeralKey: "existing_payment", // Will be regenerated if needed
              reference: existingPayment.transactionId,
            },
          };
        } else {
          return {
            success: false,
            error: {
              code: "PAYMENT_ALREADY_COMPLETED",
              message: "Payment has already been completed for this booking",
            },
          };
        }
      }

      // Create payment record
      const payment = await this.prisma.payment.create({
        data: {
          bookingId: validatedData.bookingId,
          amount: validatedData.amount,
          currency: validatedData.currency || "usd",
          transactionId: reference,
          paymentGateway: "stripe",
          paymentGatewayResponse: JSON.stringify({
            paymentIntentId: paymentIntentResponse.paymentIntentId,
            clientSecret: paymentIntentResponse.clientSecret,
          }),
          paymentStatus: "PENDING",
        },
      } as any);

      // Create audit log
      await Database.createAuditLog(
        userId,
        "PAYMENT_INITIALIZED",
        "payment",
        payment.id,
        null,
        { amount: validatedData.amount, reference }
      );

      return {
        success: true,
        data: {
          payment,
          clientSecret: paymentIntentResponse.clientSecret,
          ephemeralKey: paymentIntentResponse.ephemeralKey,
          reference,
        },
      };
    } catch (error: any) {
      console.error("Process payment error:", error);
      return {
        success: false,
        error: {
          code: "PROCESS_PAYMENT_FAILED",
          message: "Failed to process payment",
        },
      };
    }
  }

  async verifyPayment(reference: string): Promise<ApiResponse> {
    try {
      // Find payment by transaction ID
      const payment = await this.prisma.payment.findUnique({
        where: { transactionId: reference },
        include: {
          booking: true,
        },
      });

      if (!payment) {
        return {
          success: false,
          error: {
            code: "PAYMENT_NOT_FOUND",
            message: "Payment not found",
          },
        };
      }

      if (payment.paymentStatus === "COMPLETED") {
        return {
          success: false,
          error: {
            code: "PAYMENT_ALREADY_VERIFIED",
            message: "Payment has already been verified",
          },
        };
      }

      // Get payment gateway response to extract payment intent ID
      const gatewayResponse = JSON.parse(
        (payment.paymentGatewayResponse as string) || "{}"
      );
      const paymentIntentId = gatewayResponse.paymentIntentId;

      if (!paymentIntentId) {
        return {
          success: false,
          error: {
            code: "PAYMENT_INTENT_NOT_FOUND",
            message: "Payment intent ID not found",
          },
        };
      }

      // Retrieve payment intent from Stripe
      const paymentIntentResponse =
        await this.stripeService.retrievePaymentIntent(paymentIntentId);

      if (!paymentIntentResponse.success) {
        return {
          success: false,
          error: {
            code: "PAYMENT_VERIFICATION_FAILED",
            message: "Failed to retrieve payment intent",
          },
        };
      }

      const paymentIntent = paymentIntentResponse.data;

      if (paymentIntent.status !== "succeeded") {
        // Update payment status to failed
        await this.prisma.payment.update({
          where: { id: payment.id },
          data: {
            paymentStatus: "FAILED",
            paymentGatewayResponse: JSON.stringify(paymentIntent),
          },
        });

        return {
          success: false,
          error: {
            code: "PAYMENT_VERIFICATION_FAILED",
            message: "Payment not successful",
          },
        };
      }

      // Update payment status to completed
      const updatedPayment = await this.prisma.$transaction(async (tx) => {
        // Update payment
        const updated = await tx.payment.update({
          where: { id: payment.id },
          data: {
            paymentStatus: "COMPLETED",
            paidAt: new Date(),
            netAmount: paymentIntent.amount / 100,
            paymentGatewayResponse: JSON.stringify(paymentIntent),
          },
        });

        // Update booking payment status
        await tx.booking.update({
          where: { id: payment.bookingId },
          data: {
            paymentStatus: "COMPLETED",
          },
        });

        return updated;
      });

      // Create audit log
      await Database.createAuditLog(
        "system",
        "PAYMENT_VERIFIED",
        "payment",
        payment.id,
        { status: payment.paymentStatus },
        { status: "COMPLETED", amount: paymentIntent.amount / 100 }
      );

      return {
        success: true,
        data: updatedPayment,
      };
    } catch (error: any) {
      console.error("Verify payment error:", error);
      return {
        success: false,
        error: {
          code: "VERIFY_PAYMENT_FAILED",
          message: "Failed to verify payment",
        },
      };
    }
  }

  async refundPayment(
    paymentId: string,
    data: any,
    userId: string
  ): Promise<ApiResponse> {
    try {
      const validatedData = refundPaymentSchema.parse(data);

      const payment: any = await this.prisma.payment.findUnique({
        where: { id: paymentId },
        include: {
          booking: true,
        },
      });

      if (!payment) {
        return {
          success: false,
          error: {
            code: "PAYMENT_NOT_FOUND",
            message: "Payment not found",
          },
        };
      }

      if (payment.paymentStatus !== "COMPLETED") {
        return {
          success: false,
          error: {
            code: "PAYMENT_NOT_COMPLETED",
            message: "Can only refund completed payments",
          },
        };
      }

      if (payment.refundAmount && payment.refundAmount > 0) {
        return {
          success: false,
          error: {
            code: "PAYMENT_ALREADY_REFUNDED",
            message: "Payment has already been refunded",
          },
        };
      }

      // Get payment gateway response to extract payment intent ID
      const gatewayResponse = JSON.parse(
        (payment.paymentGatewayResponse as string) || "{}"
      );
      const paymentIntentId = gatewayResponse.paymentIntentId;

      if (!paymentIntentId) {
        return {
          success: false,
          error: {
            code: "PAYMENT_INTENT_NOT_FOUND",
            message: "Payment intent ID not found",
          },
        };
      }

      // Process refund with Stripe
      const refundResponse = await this.stripeService.createRefund({
        paymentIntentId,
        amount: validatedData.amount
          ? Math.round(validatedData.amount * 100)
          : undefined,
        reason: validatedData.reason,
      });

      if (!refundResponse.success) {
        return {
          success: false,
          error: {
            code: "REFUND_PROCESSING_FAILED",
            message: "Failed to process refund",
          },
        };
      }

      // Update payment record
      const updatedPayment = await this.prisma.payment.update({
        where: { id: paymentId },
        data: {
          refundAmount:
            validatedData.amount || payment.netAmount || payment.amount,
          refundedAt: new Date(),
          refundReason: validatedData.reason,
          paymentGatewayResponse: JSON.stringify(refundResponse.data),
        },
      });

      // Create audit log
      await Database.createAuditLog(
        userId,
        "PAYMENT_REFUNDED",
        "payment",
        paymentId,
        { refundAmount: 0 },
        { refundAmount: validatedData.amount, reason: validatedData.reason }
      );

      return {
        success: true,
        data: updatedPayment,
      };
    } catch (error: any) {
      console.error("Refund payment error:", error);
      return {
        success: false,
        error: {
          code: "REFUND_PAYMENT_FAILED",
          message: "Failed to refund payment",
        },
      };
    }
  }

  // Payment Methods Management
  async addPaymentMethod(data: any, userId: string): Promise<ApiResponse> {
    try {
      const validatedData = addPaymentMethodSchema.parse(data);

      // In a real implementation, this would validate the payment method token
      // with the payment gateway before saving

      const paymentMethod = await this.prisma.paymentMethod.create({
        data: {
          userId,
          type: validatedData.type,
          tokenId: validatedData.tokenId,
          isDefault: validatedData.isDefault,
          billingAddress: validatedData.billingAddress,
        },
      });

      // If this is set as default, unset other default payment methods
      if (validatedData.isDefault) {
        await this.prisma.paymentMethod.updateMany({
          where: {
            userId,
            id: { not: paymentMethod.id },
          },
          data: {
            isDefault: false,
          },
        });
      }

      // Create audit log
      await Database.createAuditLog(
        userId,
        "PAYMENT_METHOD_ADDED",
        "payment_method",
        paymentMethod.id,
        null,
        { type: validatedData.type, isDefault: validatedData.isDefault }
      );

      return {
        success: true,
        data: paymentMethod,
      };
    } catch (error: any) {
      console.error("Add payment method error:", error);
      return {
        success: false,
        error: {
          code: "ADD_PAYMENT_METHOD_FAILED",
          message: "Failed to add payment method",
        },
      };
    }
  }

  async getUserPaymentMethods(userId: string): Promise<ApiResponse> {
    try {
      const paymentMethods = await this.prisma.paymentMethod.findMany({
        where: {
          userId,
          isActive: true,
        },
        orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
      });

      return {
        success: true,
        data: { paymentMethods },
      };
    } catch (error: any) {
      console.error("Get user payment methods error:", error);
      return {
        success: false,
        error: {
          code: "GET_USER_PAYMENT_METHODS_FAILED",
          message: "Failed to get user payment methods",
        },
      };
    }
  }

  async deletePaymentMethod(
    paymentMethodId: string,
    userId: string
  ): Promise<ApiResponse> {
    try {
      const paymentMethod = await this.prisma.paymentMethod.findUnique({
        where: { id: paymentMethodId },
      });

      if (!paymentMethod) {
        return {
          success: false,
          error: {
            code: "PAYMENT_METHOD_NOT_FOUND",
            message: "Payment method not found",
          },
        };
      }

      if (paymentMethod.userId !== userId) {
        return {
          success: false,
          error: {
            code: "UNAUTHORIZED",
            message: "You can only delete your own payment methods",
          },
        };
      }

      // Soft delete
      await this.prisma.paymentMethod.update({
        where: { id: paymentMethodId },
        data: {
          isActive: false,
        },
      });

      // Create audit log
      await Database.createAuditLog(
        userId,
        "PAYMENT_METHOD_DELETED",
        "payment_method",
        paymentMethodId,
        { isActive: true },
        { isActive: false }
      );

      return {
        success: true,
        data: { message: "Payment method deleted successfully" },
      };
    } catch (error: any) {
      console.error("Delete payment method error:", error);
      return {
        success: false,
        error: {
          code: "DELETE_PAYMENT_METHOD_FAILED",
          message: "Failed to delete payment method",
        },
      };
    }
  }

  // Payment History and Statistics
  async getPayments(
    page: number = 1,
    limit: number = 20,
    filters?: any
  ): Promise<ApiResponse> {
    try {
      const validatedFilters = paymentQuerySchema.parse(filters || {});
      const { skip, take } = Database.getPaginationParams(page, limit);

      // Build where clause
      const where: any = {};

      if (validatedFilters.userId) {
        where.booking = {
          userId: validatedFilters.userId,
        };
      }

      if (validatedFilters.status) {
        where.paymentStatus = validatedFilters.status;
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

      const [payments, total] = await Promise.all([
        this.prisma.payment.findMany({
          where,
          skip,
          take,
          include: {
            booking: {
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
                  select: {
                    id: true,
                    tripCode: true,
                    scheduledDate: true,
                  },
                },
              },
            },
            paymentMethod: {
              select: {
                id: true,
                type: true,
                last4Digits: true,
                cardBrand: true,
              },
            },
          },
          orderBy: {
            createdAt: "desc",
          },
        }),
        this.prisma.payment.count({ where }),
      ]);

      return {
        success: true,
        data: payments,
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
      console.error("Get payments error:", error);
      return {
        success: false,
        error: {
          code: "GET_PAYMENTS_FAILED",
          message: "Failed to get payments",
        },
      };
    }
  }

  async getPaymentStats(): Promise<ApiResponse> {
    try {
      const [
        totalPayments,
        completedPayments,
        pendingPayments,
        failedPayments,
        refundedPayments,
        totalRevenue,
      ] = await Promise.all([
        this.prisma.payment.count(),
        this.prisma.payment.count({ where: { paymentStatus: "COMPLETED" } }),
        this.prisma.payment.count({ where: { paymentStatus: "PENDING" } }),
        this.prisma.payment.count({ where: { paymentStatus: "FAILED" } }),
        this.prisma.payment.count({ where: { refundAmount: { gt: 0 } } }),
        this.prisma.payment.aggregate({
          where: { paymentStatus: "COMPLETED" },
          _sum: {
            netAmount: true,
          },
        }),
      ]);

      return {
        success: true,
        data: {
          totalPayments,
          completedPayments,
          pendingPayments,
          failedPayments,
          refundedPayments,
          totalRevenue: totalRevenue._sum.netAmount || 0,
        },
      };
    } catch (error: any) {
      console.error("Get payment stats error:", error);
      return {
        success: false,
        error: {
          code: "GET_PAYMENT_STATS_FAILED",
          message: "Failed to get payment statistics",
        },
      };
    }
  }
}

export default PaymentService;
