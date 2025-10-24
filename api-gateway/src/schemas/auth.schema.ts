import z from 'zod';
// Base schemas
export const UserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  roles: z.array(z.string()).default(['passenger'])
});

// export const UserSchema = z.object({
//   id: z.string().uuid().describe("Unique user identifier"),
//   email: z.string().email().describe("Email address"),
//   firstName: z.string().optional().describe("First name"),
//   lastName: z.string().optional().describe("Last name"),
//   roles: z.array(z.string()).default(["passenger"]).describe("User roles"),
// });

export const LoginRequestSchema = z.object({
  email: z.string().email().describe('Please provide a valid email address'),
  password: z.string().min(8).describe('Enter Password'),
  rememberMe: z.boolean().optional().describe('true')
});

export const RegisterRequestSchema = z.object({
  email: z.string().email().describe('Please provide a valid email address'),
  phone: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/, 'Please provide a valid phone number')
    .describe('Phone number (must be a valid phone number)'),
  password: z
    .string()
    .min(8)
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, 'Must contain uppercase, lowercase and number')
    .describe('Password must contain at least one lowercase letter, one uppercase letter, one number, and one special character'),
  firstName: z.string().describe('First name'),
  lastName: z.string().describe('Last name')
});

export const ForgotPasswordRequestSchema = z.object({
  email: z.string().email().describe('Please provide a valid email address')
});

export const ResetPasswordRequestSchema = z.object({
  token: z.string().describe('Please provide reset token'),
  newPassword: z
    .string()
    .min(8)
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, 'Must contain uppercase, lowercase and number')
    .describe('New password must contain at least one lowercase letter, one uppercase letter, one number, and one special character')
});

export const ChangePasswordRequestSchema = z.object({
  currentPassword: z.string().describe('Please provide your current password'),
  newPassword: z
    .string()
    .min(8)
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/, 'Must contain uppercase, lowercase and number')
    .describe('New password must contain at least one lowercase letter, one uppercase letter, one number, and one special character')
});

export const RegisterResponseSchema = z.object({
  success: z.boolean().describe('true'),
  message: z.string().describe('User registered successfully'),
  data: z
    .object({
      user: UserSchema.describe('User information')
    })
    .describe('User data')
});

export const LoginResponseSchema = z.object({
  success: z.boolean().describe('true'),
  message: z.string().describe('Login successful'),
  data: z
    .object({
      user: UserSchema.describe('User information')
    })
    .describe('User data')
});

export const RefreshTokenResponseSchema = z.object({
  success: z.boolean().describe('true'),
  message: z.string().describe('Token refreshed successfully')
});

export const LogoutResponseSchema = z.object({
  success: z.boolean().describe('true'),
  message: z.string().describe('Logged out successfully')
});

export const ForgotPasswordResponseSchema = z.object({
  success: z.boolean().describe('true'),
  message: z.string().describe('Password reset link sent to your email')
});

export const ResetPasswordResponseSchema = z.object({
  success: z.boolean().describe('true'),
  message: z.string().describe('Password reset successfully')
});

export const ChangePasswordResponseSchema = z.object({
  success: z.boolean().describe('true'),
  message: z.string().describe('Password changed successfully')
});

export const VerifyTokenResponseSchema = z.object({
  success: z.boolean().describe('true'),
  message: z.string().describe('Token is valid'),
  data: z
    .object({
      user: z.object({
        id: z.string().uuid().describe('Unique user identifier'),
        email: z.string().email().describe('Email address'),
        roles: z.array(z.string()).default(['passenger']).describe('User roles'),
        permissions: z.array(z.string()).default(['assign.role']).describe('permission')
      })
    })
    .describe('User data')
});

export const GetUserSessionResponseSchema = z.object({
  success: z.boolean().describe('true'),
  data: z
    .object({
      id: z.string().uuid().describe('Unique session identifier'),
      userId: z.string().uuid().describe('Unique user identifier'),
      userAgent: z.string().uuid().describe('User agent'),
      ipAddress: z.string().uuid().describe('IP address'),
      createdAt: z.string().datetime().describe('Created at'),
      lastActivity: z.string().datetime().describe('Last activity')
    })
    .describe('User session data')
});

export const RevokeSessionResponseSchema = z.object({
  success: z.boolean().describe('true'),
  message: z.string().describe('Session revoked successfully')
});
