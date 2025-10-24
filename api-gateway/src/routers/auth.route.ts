import { config } from '@gateway/config';
import {
  LoginRequestSchema,
  LoginResponseSchema,
  RefreshTokenResponseSchema,
  RegisterRequestSchema,
  RegisterResponseSchema
} from '@gateway/schemas/auth.schema';
import { AxiosService } from '@gateway/services/axios';
import { os } from '@orpc/server';

// .tag("Authentication")
//   .prefix("/auth")
export const register = os
  .route({
    method: 'POST',
    path: '/v1/register',
    summary: 'Register a new user',
    description: 'Create a new user account with email and password',
    tags: ['Authentication'],
    successStatus: 201
  })
  .input(RegisterRequestSchema)
  .output(RegisterResponseSchema)
  .errors({
    INTERNAL_SERVER_ERROR: {
      status: 500,
      message: 'Internal server error'
    },
    BAD_REQUEST: {
      status: 400,
      message: 'Validation Error'
    },
    UNAUTHORIZED: {
      status: 401,
      message: 'Invalid token or token expired'
    },
    FORBIDDEN: {
      status: 403,
      message: 'Unauthorized error'
    },
    NOT_FOUND: {
      status: 404,
      message: 'Route Not Found'
    },
    CONFLICT: {
      status: 409,
      message: 'Conflict error'
    },
    TOO_MANY_REQUESTS: {
      status: 429,
      message: 'Request timeout error.'
    }
  })
  .handler(async ({}) => {
    // Implementation will be in the service
    // const response = await axios.post(
    //   "http://localhost:4000/api/v1/register",
    //   input
    // );

    return {
      success: true,
      message: 'User registered successfully',
      data: {
        user: {
          id: 'string',
          email: 'string',
          phone: 'string',
          firstName: 'string',
          lastName: 'string',
          roles: ['passenger']
        }
      }
    };
  });

export const login = os
  .route({
    method: 'POST',
    path: '/v1/login',
    summary: 'Login',
    description: 'Login user.',
    tags: ['Authentication'],
    successStatus: 200
  })
  .input(LoginRequestSchema)
  .output(LoginResponseSchema)
  .errors({
    INTERNAL_SERVER_ERROR: {
      status: 500,
      message: 'Internal server error'
    },
    BAD_REQUEST: {
      status: 400,
      message: 'Validation Error'
    },
    UNAUTHORIZED: {
      status: 401,
      message: 'Invalid token or token expired'
    },
    FORBIDDEN: {
      status: 403,
      message: 'Unauthorized error'
    },
    NOT_FOUND: {
      status: 404,
      message: 'Route Not Found'
    },
    CONFLICT: {
      status: 409,
      message: 'Conflict error'
    },
    TOO_MANY_REQUESTS: {
      status: 429,
      message: 'Request timeout error.'
    }
  })
  .handler(async ({ input }) => {
    // Proxy the request to the auth service
    const axiosService = new AxiosService(config.AUTH_BASE_URL || 'http://localhost:3001');
    const response = await axiosService.axios.post('/login', input);

    return response.data;
  });

export const refreshToken = os
  .route({
    method: 'POST',
    path: '/v1/refresh',
    summary: 'Refresh token',
    description: 'Generate new access token',
    tags: ['Authentication'],
    successStatus: 200
  })
  .output(RefreshTokenResponseSchema)
  .errors({
    INTERNAL_SERVER_ERROR: {
      status: 500,
      message: 'Internal server error'
    },
    BAD_REQUEST: {
      status: 400,
      message: 'Validation Error'
    },
    UNAUTHORIZED: {
      status: 401,
      message: 'Invalid token or token expired'
    },
    FORBIDDEN: {
      status: 403,
      message: 'Unauthorized error'
    },
    NOT_FOUND: {
      status: 404,
      message: 'Route Not Found'
    },
    CONFLICT: {
      status: 409,
      message: 'Conflict error'
    },
    TOO_MANY_REQUESTS: {
      status: 429,
      message: 'Request timeout error.'
    }
  })
  .handler(async ({}) => {
    // Implementation will be in the service
    // const response = await axios.post(
    //   "http://localhost:4000/api/v1/register",
    //   input
    // );

    return {
      success: true,
      message: 'Token refreshed successfully'
    };
  });
