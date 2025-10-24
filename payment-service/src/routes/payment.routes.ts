// ============================================================================
// PAYMENT ROUTES
// ============================================================================

import {
  addPaymentMethodSchema,
  paymentQuerySchema,
  processPaymentSchema,
  refundPaymentSchema,
} from "@josephboadi/transport-shared";
import { Router } from "express";
import PaymentController from "../controllers/payment.controller";
import {
  validateQuery,
  validateRequest,
} from "../middleware/validation.middleware";

const router = Router();
const paymentController = new PaymentController();

// Payment Processing Routes
router.post(
  "/payments/process",
  validateRequest(processPaymentSchema),
  paymentController.processPayment
);
router.post("/payments/create-intent", paymentController.createPaymentIntent);
router.get("/payments/verify/:reference", paymentController.verifyPayment);
router.post(
  "/payments/:id/refund",
  validateRequest(refundPaymentSchema),
  paymentController.refundPayment
);

// Payment Methods Management Routes
router.post(
  "/payment-methods",
  validateRequest(addPaymentMethodSchema),
  paymentController.addPaymentMethod
);
router.get("/payment-methods", paymentController.getUserPaymentMethods);
router.delete("/payment-methods/:id", paymentController.deletePaymentMethod);

// Payment History and Statistics Routes
router.get(
  "/payments",
  validateQuery(paymentQuerySchema),
  paymentController.getPayments
);
router.get("/payments/stats", paymentController.getPaymentStats);

export default router;
