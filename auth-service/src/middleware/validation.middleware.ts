// ============================================================================
// VALIDATION MIDDLEWARE
// ============================================================================

import { ApiResponse, HttpStatus } from "@josephboadi/transport-shared";
import { NextFunction, Request, Response } from "express";
import { ZodSchema } from "zod";

export const validateRequest = (schema: ZodSchema) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      schema.parse(req.body);
      next();
    } catch (error: any) {
      const response: ApiResponse = {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Invalid request data",
          details: error.errors,
        },
      };
      res.status(HttpStatus.BAD_REQUEST).json(response);
    }
  };
};

export default validateRequest;
