import { AuthenticatedRequest } from '@josephboadi/transportation-shared';
import { NextFunction, Response } from 'express';

export async function createContext(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  return {
    req,
    res,
    next
  };
}

export type Context = Awaited<ReturnType<typeof createContext>>;
