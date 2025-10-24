import { router } from '@gateway/routers';
import { RegisterRequestSchema, UserSchema } from '@gateway/schemas/auth.schema';
import { OpenAPIHandler } from '@orpc/openapi/node';
import { OpenAPIReferencePlugin } from '@orpc/openapi/plugins';
import { onError } from '@orpc/server';
import { CORSPlugin } from '@orpc/server/plugins';
import { ZodToJsonSchemaConverter } from '@orpc/zod/zod4';
import axios from 'axios';
import cookieParser from 'cookie-parser';
import cookieSession from 'cookie-session';
import cors from 'cors';
import express, { NextFunction, Response } from 'express';
import proxy from 'express-http-proxy';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { config } from './config';
// import { createProxyMiddleware, Options } from 'http-proxy-middleware';
// import { createServer } from 'node:http';
import { HttpStatus } from '@josephboadi/transport-shared';
import { ApiResponse } from '@josephboadi/transportation-shared';
import ConnectRedis from 'connect-redis';
import session from 'express-session';
import SessionService from './services/session.service';
import { generateRequestId, generateSessionId } from './utils';

const app = express();

// Security middleware
app.use(helmet());

app.use((_req, res, next) => {
  res.setHeader('Content-Security-Policy', "script-src 'self' https://cdn.jsdelivr.net 'unsafe-inline';");
  next();
});

app.use(
  cors({
    origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:4000', 'http://localhost:3000'],
    credentials: true
  })
);

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000, // limit each IP to 1000 requests per windowMs
  message: 'Too many requests from this IP',
  standardHeaders: true,
  legacyHeaders: true,
  keyGenerator: (req: any) => req.headers['x-forwarded-for']?.toString().split(',')[0].trim() || req.socket.remoteAddress || ''
});
app.use(limiter);

// app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.set('trust proxy', true);
app.use(cookieParser());
app.use(
  cookieSession({
    name: 'session',
    keys: [`${config.SECRET_KEY_ONE}`, `${config.SECRET_KEY_TWO}`],
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    httpOnly: true,
    secure: config.NODE_ENV === 'production',
    sameSite: config.NODE_ENV === 'production' ? 'none' : 'lax'
  })
);

SessionService.initialize();
// Get => Redis client from SessionService
const redisClient = SessionService.getRedisClient();
const RedisStore = new ConnectRedis({
  client: redisClient,
  prefix: 'session'
});

app.use(
  session({
    store: RedisStore,
    name: 'transport-session',
    secret: config.JWT_TOKEN!,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      maxAge: 604800000,
      secure: false,
      httpOnly: true,
      sameSite: 'lax'
    }
  })
);
// app.set('trust proxy', 1);

// const authenticate = async (req: any, res: Response, next: NextFunction) => {
//   try {
//     // Check if access token exists in session
//     let accessToken = req.session.accessToken;

//     console.log('Authenticate=====================================,', req.session);

//     req.token = accessToken;
//     return next();
//   } catch (error: any) {
//     console.error('Authentication error:', error);
//     res.status(500).json({ error: 'Authentication service unavailable' });
//   }
// };

// Check session
app.use(async (req: any, res: Response, next: NextFunction) => {
  try {
    // Skip session middleware for auth endpoints (login, register, etc.)
    if (req.path.startsWith('/api/v1/login') || req.path.startsWith('/api/v1/register')) {
      return next();
    }

    // Get session ID from cookie or header
    const sessionId = req.session?.sessionId || (req.headers['x-session-id'] as string);
    // const sessionId = req.session.sessionId;
    // console.log('Session Middleware===============================================, ', sessionId);

    if (!sessionId) {
      const response: ApiResponse = {
        success: false,
        error: {
          code: 'SESSION_REQUIRED',
          message: 'Session required for this request'
        }
      };
      res.status(HttpStatus.UNAUTHORIZED).json(response);
      return;
    }

    // Validate and refresh session if needed
    const { session, tokensRefreshed } = await SessionService.validateAndRefreshSession(sessionId);

    if (!session) {
      const response: ApiResponse = {
        success: false,
        error: {
          code: 'SESSION_INVALID',
          message: 'Invalid or expired session'
        }
      };
      res.status(HttpStatus.UNAUTHORIZED).json(response);
      return;
    }

    // Attach session data to request
    req.sessionData = session;
    req.sessionId = sessionId;

    // If tokens were refreshed, set new tokens in response headers
    if (tokensRefreshed) {
      res.setHeader('X-New-Access-Token', session.tokens.accessToken);
      res.setHeader('X-New-Refresh-Token', session.tokens.refreshToken);
    }

    next();
  } catch (error: any) {
    console.error('Session middleware error:', error);
    const response: ApiResponse = {
      success: false,
      error: {
        code: 'SESSION_ERROR',
        message: 'Session validation failed'
      }
    };
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response);
  }
});

// Proxy configuration with token forwarding
const createProxyMiddleware = (target: any, options: any) => {
  return proxy(target, {
    proxyReqOptDecorator: (proxyReqOpts: any, srcReq: any) => {
      // Forward: JWT token in Authorization header

      if (srcReq.sessionData) {
        // console.log('srcReq.sessionData=========================================', srcReq.sessionData);
        // Add user context headers
        proxyReqOpts.headers['X-User-ID'] = srcReq?.sessionData?.userId || '';
        proxyReqOpts.headers['X-User-Email'] = srcReq?.sessionData?.email || '';
        proxyReqOpts.headers['X-User-Type'] = srcReq?.sessionData?.userType || '';

        // Add user roles
        const roles = srcReq?.sessionData?.roles?.map((role: any) => role.name);
        proxyReqOpts.headers['X-User-Roles'] = JSON.stringify(roles) || '';

        // Add user permissions
        const permissions = srcReq?.sessionData?.permissions?.map((permission: any) => permission.name);
        proxyReqOpts.headers['X-User-Permissions'] = JSON.stringify(permissions) || '';

        // Add authorization header with access token
        proxyReqOpts.headers['Authorization'] = `Bearer ${srcReq.sessionData.accessToken}` || '';
      }

      // Add request tracking headers
      proxyReqOpts.headers['X-Request-ID'] = generateRequestId();
      proxyReqOpts.headers['X-Forwarded-For'] = srcReq.ip || srcReq.connection.remoteAddress || 'unknown';
      proxyReqOpts.headers['X-Forwarded-Proto'] = srcReq.protocol;
      proxyReqOpts.headers['X-Forwarded-Host'] = srcReq.get('host') || '';

      // Forward user context
      // if (srcReq.user) {
      //   proxyReqOpts.headers['X-User-Id'] = srcReq.user.userId;
      //   proxyReqOpts.headers['X-User-Username'] = srcReq.user.username;
      //   proxyReqOpts.headers['X-User-Email'] = srcReq.user.email;
      //   proxyReqOpts.headers['X-User-Roles'] = JSON.stringify(srcReq.user.roles);
      // }
      // console.log('proxyReqOpts======================================,', proxyReqOpts);
      return proxyReqOpts;
    },
    proxyReqPathResolver: (req) => {
      const originalUrl = req.originalUrl;
      const servicePath = options.stripPath || '';

      // console.log('OriginalPath=========================================, ', req);
      // console.log('Path=========================================, ', servicePath);
      return originalUrl;
      // return originalUrl.replace(servicePath, '');
    },
    proxyErrorHandler: (err, res, _next) => {
      console.error('Proxy error:', err);
      res.status(500).json({
        error: 'Service temporarily unavailable',
        message: 'Please try again later'
      });
    }
  });
};

// Auth routes - proxy to auth service
app.post('/api/v1/register', async (req: any, res) => {
  try {
    const response = await axios.post(`${config.AUTH_BASE_URL}/api/v1/auth/register`, req.body);

    // Store tokens in session
    if (response.data.success && response.data.data) {
      // req.session.accessToken = response.data.data.accessToken;
      // req.session.refreshToken = response.data.data.refreshToken;
      // req.session.expiresIn = response.data.data.expiresIn;
      const { user, tokens } = response.data.data;

      // Generate session ID
      const sessionId = generateSessionId();
      req.session.sessionId = sessionId;

      try {
        // Create session in Redis
        await SessionService.createSession(sessionId, user, response.data.data.roles || [], response.data.data.permissions || [], tokens);

        // // Set session cookie for automatic browser management
        // // const config = ConfigManager.get();
        // // const cookieOptions = {
        // //   maxAge: 604800000,
        // //   httpOnly: true, // Prevent client-side access (secure)
        // //   secure: false, // Allow HTTP for development
        // //   sameSite: 'lax' as const, // Allow cross-site requests
        // //   path: '/' // Available for all paths
        // // };

        // // req.session.id = sessionId;
        // // res.cookie('sessionId', sessionId, cookieOptions);

        // // Verify cookie was set by checking response headers
        // // const setCookieHeader = res.getHeader('set-cookie');

        // Set session ID in response header as well
        res.setHeader('X-Session-ID', sessionId);

        // // Add sessionId to response data for client
        // response.data.sessionId = sessionId;
      } catch (error) {
        console.error('❌ Failed to create session:', error);
        console.error('Session creation error details:', {
          sessionId,
          userId: user.id,
          error: (error as Error).message
        });
      }

      res.json({
        success: true,
        data: {
          user: response.data.data.user
        },
        message: 'Login successful'
      });
    }
  } catch (error: any) {
    const status = error.response?.status || 500;
    const errorData = error.response?.data || { error: 'Registration failed' };
    res.status(status).json(errorData);
  }
});

app.post('/api/v1/login', async (req: any, res) => {
  try {
    const response = await axios.post(`${config.AUTH_BASE_URL}/api/v1/auth/login`, req.body);

    // Store tokens in session
    if (response.data.success && response.data.data) {
      // req.session.accessToken = response.data.data.accessToken;
      // req.session.refreshToken = response.data.data.refreshToken;
      // req.session.expiresIn = response.data.data.expiresIn;
      const { user, tokens } = response.data.data;

      // Generate session ID
      const sessionId = generateSessionId();
      req.session.sessionId = sessionId;

      try {
        // Create session in Redis
        await SessionService.createSession(sessionId, user, response.data.data.roles || [], response.data.data.permissions || [], tokens);

        // // Set session cookie for automatic browser management
        // // const config = ConfigManager.get();
        // // const cookieOptions = {
        // //   maxAge: 604800000,
        // //   httpOnly: true, // Prevent client-side access (secure)
        // //   secure: false, // Allow HTTP for development
        // //   sameSite: 'lax' as const, // Allow cross-site requests
        // //   path: '/' // Available for all paths
        // // };

        // // req.session.id = sessionId;
        // // res.cookie('sessionId', sessionId, cookieOptions);

        // // Verify cookie was set by checking response headers
        // // const setCookieHeader = res.getHeader('set-cookie');

        // Set session ID in response header as well
        res.setHeader('X-Session-ID', sessionId);

        // // Add sessionId to response data for client
        // response.data.sessionId = sessionId;
      } catch (error) {
        console.error('❌ Failed to create session:', error);
        console.error('Session creation error details:', {
          sessionId,
          userId: user.id,
          error: (error as Error).message
        });
      }

      res.json({
        success: true,
        data: {
          user: response.data.data.user
        },
        message: 'Login successful'
      });
    }
  } catch (error: any) {
    const status = error.response?.status || 500;
    const errorData = error.response?.data || { error: 'Login failed' };
    res.status(status).json(errorData);
  }
});

app.post('/api/v1/refresh', async (req: any, res) => {
  try {
    // console.log('Refresh Token==================================, ', req.session.refreshToken);
    // Call auth service refresh token
    const response = await axios.post(`${config.AUTH_BASE_URL}/refresh`, {
      refreshToken: req.session.refreshToken
    });

    if (response.data.success && response.data.data) {
      req.session.accessToken = response.data.data.accessToken;
      req.session.refreshToken = response.data.data.refreshToken;
      req.session.expiresIn = response.data.data.expiresIn;

      res.json({
        success: true,
        message: 'Token refreshed successfully'
      });
    }

    // res.json({ message: 'Logout successful' });
  } catch (error: any) {
    const status = error.response?.status || 500;
    const errorData = error.response?.data || { error: 'token refresh failed' };
    res.status(status).json(errorData);
  }
});

app.post('/api/v1/forgot-password', async (req: any, res) => {
  try {
    // Call auth service forgot-password
    const response = await axios.post(`${config.AUTH_BASE_URL}/forgot-password`, req.body);

    if (response.data.success) {
      res.json({
        success: true,
        message: 'Password reset link sent to your email'
      });
    }
  } catch (error: any) {
    const status = error.response?.status || 500;
    const errorData = error.response?.data || { error: 'token refresh failed' };
    res.status(status).json(errorData);
  }
});

app.post('/api/v1/reset-password', async (req: any, res) => {
  try {
    // Call auth service reset-password
    const response = await axios.post(`${config.AUTH_BASE_URL}/reset-password`, req.body);

    if (response.data.success) {
      res.json({
        success: true,
        message: 'Password reset successfully'
      });
    }
  } catch (error: any) {
    const status = error.response?.status || 500;
    const errorData = error.response?.data || { error: 'token refresh failed' };
    res.status(status).json(errorData);
  }
});

// Session info endpoint (accepts sessionId from header, cookie, or query param for testing)
app.get('/api/v1/session', async (req: any, res) => {
  try {
    // console.log('=== SESSION ROUTE CALLED ===');
    // console.log('Session:', req.session);
    // console.log('Headers:', req.headers);
    // console.log('Query:', req.query);

    // Get session ID from multiple sources for testing
    const sessionId = req.session?.sessionId || (req.headers['x-session-id'] as string) || (req.query.sessionId as string);

    // console.log('Final sessionId:', sessionId);

    if (!sessionId) {
      const response: ApiResponse = {
        success: false,
        error: {
          code: 'SESSION_REQUIRED',
          message: 'Session ID required (cookie, X-Session-ID header, or sessionId query param)'
        }
      };
      return res.status(401).json(response);
    }

    // Validate session manually
    // console.log(`Validating session: ${sessionId}`);
    const { session, tokensRefreshed } = await SessionService.validateAndRefreshSession(sessionId);

    // console.log(`Session validation result:`, !!session);
    if (session) {
      console.log(
        `Session user: ${session.userId}, roles:`,
        session.roles?.map((r: any) => r.name)
      );
    }

    if (!session) {
      // console.log(`Session not found or invalid: ${sessionId}`);
      const response: ApiResponse = {
        success: false,
        error: {
          code: 'SESSION_INVALID',
          message: 'Invalid or expired session'
        }
      };
      return res.status(401).json(response);
    }

    // If tokens were refreshed, set new tokens in response headers
    if (tokensRefreshed) {
      res.setHeader('X-New-Access-Token', session.tokens.accessToken);
      res.setHeader('X-New-Refresh-Token', session.tokens.refreshToken);
    }

    const response: ApiResponse = {
      success: true,
      data: {
        user: {
          id: session.userId,
          email: session.email,
          userType: session.userType
        },
        roles: session.roles.map((role: any) => ({
          id: role.id,
          name: role.name,
          displayName: role.displayName
        })),
        permissions: session.permissions.map((permission: any) => ({
          id: permission.id,
          name: permission.name,
          displayName: permission.displayName
        })),
        createdAt: session.createdAt,
        lastAccessedAt: session.lastAccessedAt
      }
    };
    res.status(200).json(response);
  } catch (error: any) {
    console.log(error);
    const response: ApiResponse = {
      success: false,
      error: {
        code: 'SESSION_INFO_FAILED',
        message: 'Failed to get session info'
      }
    };
    res.status(500).json(response);
  }
});

app.post('/api/v1/logout', async (req: any, res) => {
  try {
    const sessionId = req.session?.sessionId || (req.headers['x-session-id'] as string);

    if (sessionId) {
      await SessionService.deleteSession(sessionId);

      req.session = null;
      // Clear session cookie
      res.clearCookie('sessionId');

      const response: ApiResponse = {
        success: true,
        data: { message: 'Logged out successfully' }
      };

      res.status(HttpStatus.OK).json(response);
    } else {
      const response: ApiResponse = {
        success: false,
        error: {
          code: 'NO_SESSION',
          message: 'No active session found'
        }
      };

      res.status(HttpStatus.BAD_REQUEST).json(response);
    }
  } catch (error: any) {
    console.error('Logout error:', error);
    const response: ApiResponse = {
      success: false,
      error: {
        code: 'LOGOUT_FAILED',
        message: 'Failed to logout'
      }
    };
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json(response);
  }
});

// app.use('/api/v1/auth', proxy('http://localhost:3001'));
// app.use('/api/v1/permission', proxy('http://localhost:3011'));
app.use('/api/v1/auth', createProxyMiddleware('http://localhost:3001', { stripPath: '/api/v1/auth' }));
app.use('/api/v1/users', createProxyMiddleware('http://localhost:3002', { stripPath: '/api/v1/users' }));
app.use('/api/v1/permissions', createProxyMiddleware('http://localhost:3003', { stripPath: '/api/v1/permissions' }));
app.use('/api/v1/roles', createProxyMiddleware('http://localhost:3003', { stripPath: '/api/v1/roles' }));
app.use('/api/v1/drivers', createProxyMiddleware('http://localhost:3004', { stripPath: '/api/v1/drivers' }));
app.use('/api/v1/vehicles', createProxyMiddleware('http://localhost:3004', { stripPath: '/api/v1/vehicles' }));
app.use('/api/v1/routes', createProxyMiddleware('http://localhost:3006', { stripPath: '/api/v1/routes' }));
app.use('/api/v1/trips', createProxyMiddleware('http://localhost:3007', { stripPath: '/api/v1/trips' }));
app.use('/api/v1/bookings', createProxyMiddleware('http://localhost:3008', { stripPath: '/api/v1/bookings' }));
app.use('/api/v1/payments', createProxyMiddleware('http://localhost:3009', { stripPath: '/api/v1/payments' }));
app.use('/api/v1/payment-methods', createProxyMiddleware('http://localhost:3009', { stripPath: '/api/v1/payment-methods' }));
app.use('/api/v1/notifications', createProxyMiddleware('http://localhost:3010', { stripPath: '/api/v1/notifications' }));
app.use('/api/v1/analytics', createProxyMiddleware('http://localhost:3011', { stripPath: '/api/v1/analytics' }));
app.use('/api/v1/reports', createProxyMiddleware('http://localhost:3011', { stripPath: '/api/v1/reports' }));
app.use('/api/v1/locations', createProxyMiddleware('http://localhost:3005', { stripPath: '/api/v1/locations' }));

// Service routes with proxy
// const services = [
//   { path: '/api/auth', target: 'http://localhost:3001' },
//   { path: "/api/users", target: "http://user-service:3002" },
//   { path: '/api/locations', target: 'http://localhost:3005' }
//   { path: "/api/routes", target: "http://route-service:3004" },
//   { path: "/api/trips", target: "http://trip-service:3005" },
//   { path: "/api/bookings", target: "http://booking-service:3006" },
//   { path: "/api/payments", target: "http://payment-service:3007" },
//   { path: "/api/drivers", target: "http://driver-service:3008" },
//   { path: "/api/notifications", target: "http://notification-service:3009" },
//   { path: "/api/analytics", target: "http://analytics-service:3010" },
//   { path: "/api/permissions", target: "http://permission-service:3011" },
// ];

// services.forEach((service) => {
//   app.use(
//     service.path,
//     createProxyMiddleware({
//       target: service.target,
//       changeOrigin: true,
//       timeout: 30000,
//       onError: (err: any, _req: Request, res: Response) => {
//         console.error(`Proxy error for ${service.path}:`, err);
//         res.status(500).json({
//           success: false,
//           error: {
//             code: 'PROXY_ERROR',
//             message: 'Service temporarily unavailable'
//           }
//         });
//       }
//     } as Options)
//   );
// });

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

const handler = new OpenAPIHandler(router, {
  interceptors: [
    onError((error) => {
      console.error(error);
    })
  ],
  plugins: [
    new CORSPlugin(),
    // new ZodSmartCoercionPlugin(),
    new OpenAPIReferencePlugin({
      //   schemaConverters: [new ZodToJsonSchemaConverter()],
      // docsProvider: 'swagger', // default: 'scalar'
      // docsProvider: 'scalar', // default: 'scalar'
      schemaConverters: [new ZodToJsonSchemaConverter()],
      specGenerateOptions: {
        info: {
          title: 'ORPC Playground',
          version: '1.0.0'
        },

        commonSchemas: {
          RegisterUser: { schema: RegisterRequestSchema },
          User: { schema: UserSchema },
          UndefinedError: { error: 'UndefinedError' }
        }
        // security: [{ bearerAuth: [] }],
        // components: {
        //   securitySchemes: {
        //     bearerAuth: {
        //       type: "http",
        //       scheme: "bearer",
        //     },
        //   },
        // },
      },
      docsConfig: {
        // provider: 'swagger', // 👈 or "scalar"
        provider: 'scalar', // 👈 or "swagger"
        authentication: {
          securitySchemes: {
            bearerAuth: {
              token: 'default-token'
            }
          }
        }
      }
    })
  ]
});

// Attach ORPC handler to Express
app.all('/api', async (req, res) => {
  const result = await handler.handle(req, res, {
    prefix: '/api',
    context: { headers: req.headers }
  });

  if (!result.matched) {
    res.status(404).json({
      success: false,
      error: {
        code: 'NOT_FOUND',
        message: 'Endpoint not found'
      }
    });
  }
});

// 404 handler
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    error: {
      code: 'NOT_FOUND',
      message: 'Endpoint not found'
    }
  });
});

const PORT = process.env.PORT || 4000;
app.listen(4000, () => {
  console.log(`API Gateway running on port ${PORT}`);
});
