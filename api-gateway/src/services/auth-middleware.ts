/* eslint-disable @typescript-eslint/no-explicit-any */
// import { config } from '@gateway/config';
// import { BadRequestError, IAuthPayload, NotAuthorizedError } from '@gateway/interfaces';
// import { BadRequestError, IAuthPayload, NotAuthorizedError } from '@gateway/interfaces';
// import axios from 'axios';
// import { NextFunction, Request, Response } from 'express';
// import { verify } from 'jsonwebtoken';
// import { UAParser } from 'ua-parser-js';

// class AuthMiddleware {
//   public async verifyUser(req: Request, _res: Response, next: NextFunction): Promise<void> {
//     if (!req?.session?.jwt) {
//       throw new NotAuthorizedError('Token is not available. Please login again.', 'GatewayService verifyUser() method error');
//     }

//     try {
//       // const payload: IAuthPayload = verify(req.session?.jwt || req.headers.session_token, `${config.JWT_TOKEN}`) as IAuthPayload;
//       // eslint-disable-next-line @typescript-eslint/no-explicit-any
//       const payload: IAuthPayload = verify(req?.session?.jwt, `${config.JWT_TOKEN}`) as IAuthPayload;
//       req.currentUser = payload;
//       // const loggedinuser = await redis.get(`${payload.User_ID}`);
//       // if (JSON.parse(loggedinuser!.toString()).token !== req?.session?.jwt) {
//       //   console.log('You are logged in on another device======================, ');
//       //   throw new NotAuthorizedError('Token is not available. Please login again.', 'GatewayService verifyUser() method error');
//       // }
//     } catch (error) {
//       console.log('Verify User Error======================, ', error);
//       throw new NotAuthorizedError(
//         'Token is not available. Please login again.',
//         'GatewayService verifyUser() method invalid session error'
//       );
//     }
//     next();
//   }

//   public checkAuthentication(req: Request, _res: Response, next: NextFunction): void {
//     if (!req.currentUser) {
//       throw new BadRequestError('Authentication is required to access this route.', 'GatewayService checkAuthentication() method error');
//     }
//     next();
//   }

//   // eslint-disable-next-line @typescript-eslint/no-explicit-any
//   public async getMetaData(req: any, _res: Response, next: NextFunction): Promise<void> {
//     if (!req.currentUser) {
//       const ip = req.headers['x-forwarded-for']?.toString().split(',')[0].trim() || req.socket.remoteAddress;
//       const lip = ip?.split(':')[2];

//       if (lip !== 'ffff') {
//         const uaString = req.headers['user-agent']; // Raw user agent
//         const parser = new UAParser(uaString);
//         const result = parser.getResult();
//         const deviceType = result.device.type
//           ? result.device.type
//           : !result.device.type && !result.browser.name && !result.os.name
//             ? 'mobile'
//             : 'desktop';
//         const browserName = result.browser.name || 'unknown';
//         const deviceOs = result.os.name || 'unknown';
//         const response = await axios.get(`http://ip-api.com/json/${ip}`);
//         const country = response.data.status === 'success' ? response.data.country : 'unknown';
//         const city = response.data.status === 'success' ? response.data.city : 'unknown';
//         const latitude = response.data.status === 'success' ? response.data.lat : 'unknown';
//         const longitude = response.data.status === 'success' ? response.data.lon : 'unknown';
//         const userMetaData = {
//           userId: 'Unknown',
//           channel: req.headers.origin?.split('//')[1].includes('api.spepas.com')
//             ? 'GATEWAY'
//             : req.headers.origin?.split('//')[1].includes('admin.spepas.com')
//               ? 'WEBADMIN'
//               : req.headers.origin?.split('//')[1].includes('spepas.com')
//                 ? 'WEBAPP'
//                 : 'MOBILE',
//           country,
//           city,
//           latitude,
//           longitude,
//           deviceIpAddress: ip,
//           deviceType,
//           deviceOs,
//           browserName
//         };
//         req.userMetaData = userMetaData;
//       } else {
//         req.userMetaData = undefined;
//       }
//     } else {
//       const ip = req.headers['x-forwarded-for']?.toString().split(',')[0].trim() || req.socket.remoteAddress;
//       const lip = ip?.split(':')[2];

//       if (lip !== 'ffff') {
//         const uaString = req.headers['user-agent']; // Raw user agent
//         const parser = new UAParser(uaString);
//         const result = parser.getResult();
//         const deviceType = result.device.type
//           ? result.device.type
//           : !result.device.type && !result.browser.name && !result.os.name
//             ? 'mobile'
//             : 'desktop';
//         const browserName = result.browser.name || 'unknown';
//         const deviceOs = result.os.name || 'unknown';
//         const response = await axios.get(`http://ip-api.com/json/${ip}`);
//         const country = response.data.status === 'success' ? response.data.country : 'unknown';
//         const city = response.data.status === 'success' ? response.data.city : 'unknown';
//         const latitude = response.data.status === 'success' ? response.data.lat : 'unknown';
//         const longitude = response.data.status === 'success' ? response.data.lon : 'unknown';
//         const userMetaData = {
//           userId: req.currentUser.User_ID,
//           channel: req.headers.origin?.split('//')[1].includes('api.spepas.com')
//             ? 'GATEWAY'
//             : req.headers.origin?.split('//')[1].includes('admin.spepas.com')
//               ? 'WEBADMIN'
//               : req.headers.origin?.split('//')[1].includes('spepas.com')
//                 ? 'WEBAPP'
//                 : 'MOBILE',
//           country,
//           city,
//           latitude,
//           longitude,
//           deviceIpAddress: ip,
//           deviceType,
//           deviceOs,
//           browserName
//         };
//         req.userMetaData = userMetaData;
//       } else {
//         req.userMetaData = undefined;
//       }
//     }
//     next();
//   }
// }

// export const authMiddleware: AuthMiddleware = new AuthMiddleware();

import { JwtService, PermissionService } from '@josephboadi/transportation-shared';
// import { NextFunction, Request, Response } from 'express';
import { Context } from '@gateway/lib/context';
import { ORPCError, os } from '@orpc/server';

// export type AuthenticatedRequest = Request & {
//   user?: {
//     userId: string;
//     email: string;
//     userType: string;
//     roles: string[];
//   };
// };

// class AuthMiddleware {
//   private jwtService = new JwtService();
//   private permissionService = new PermissionService();

//   authenticate = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
//     try {
//       // const authHeader = req.headers.authorization;
//       if (!req?.session?.jwt) {
//         return res.status(401).json({ error: 'No token provided' });
//       }

//       // const token = authHeader.substring(7);
//       const payload = this.jwtService.verifyToken(req?.session?.jwt);
//       req.user = payload;

//       next();
//     } catch (error) {
//       res.status(401).json({ error: 'Invalid token' });
//     }
//   };

//   requirePermission = (resource: string, action: string) => {
//     return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
//       if (!req.user) {
//         return res.status(401).json({ error: 'Authentication required' });
//       }

//       const hasPermission = await this.permissionService.checkPermission(
//         req.user.userId,
//         resource,
//         action,
//         req.params.id || req.body.contextId
//       );

//       if (!hasPermission) {
//         return res.status(403).json({
//           error: 'Insufficient permissions',
//           required: `${resource}.${action}`
//         });
//       }

//       next();
//     };
//   };
// }

// export const authMiddleware: AuthMiddleware = new AuthMiddleware();

export const o = os.$context<Context>();

export const publicProcedure = o;

const jwtService = new JwtService();
const permissionService = new PermissionService();

export const requireAuth = o.middleware(async ({ context, next }) => {
  if (!context?.req?.session?.jwt) {
    throw new ORPCError('UNAUTHORIZED');
  }

  const payload = jwtService.verifyToken(context?.req?.session?.jwt);
  context.req.user = payload;

  return next();
});

// export const requirePermission = o.middleware(async ({ input, context, next }: any) => {
//   if (!context.req.user) {
//     throw new ORPCError('UNAUTHORIZED');
//   }

//   const hasPermission = await permissionService.checkPermission(
//     context.req.user.userId,
//     input.resource,
//     input.action,
//     context.req.params.id || input.contextId
//   );

//   if (!hasPermission) {
//     throw new ORPCError('FORBIDDEN');
//     // return res.status(403).json({
//     //   error: 'Insufficient permissions',
//     //   required: `${resource}.${action}`
//     // });
//   }

//   return next();
// });

export const withPermission = (resource: string, action: string) =>
  o.middleware(async ({ context, next }) => {
    const hasPermission = await permissionService.checkPermission(context.req.user!.userId, resource, action, context.req.params.id);

    if (!hasPermission) {
      throw new ORPCError('FORBIDDEN');
    }

    return next();
  });
