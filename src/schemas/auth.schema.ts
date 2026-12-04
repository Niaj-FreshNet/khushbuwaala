import { toLocalBdMobile } from '@/lib/bdPhone';
// File: schema/auth.schema.ts
import { z } from 'zod';

export const loginSchema = z.object({
  email: z.string().email('Invalid email address').min(1, 'Email is required'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const signUpSchema = z
  .object({
    fullName: z.string().min(1, 'Full name is required'),
    email: z.string().email('Invalid email address').min(1, 'Email is required'),
    // optional for now (no SMS yet); when filled it must be a Bangladeshi mobile (the server checks too)
    phone: z
      .string()
      .optional()
      .refine((v) => !v || !v.trim() || toLocalBdMobile(v) !== null, 'Enter a valid mobile number, like 01712345678'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(1, 'Confirm password is required'),
    agree: z
      .boolean()
      .refine((val) => val === true, 'You must agree to the Terms & Privacy Policy'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address').min(1, 'Email is required'),
});

export const resetPasswordSchema = z
  .object({
    password: z.string().min(6, 'Password must be at least 6 characters'),
    confirmPassword: z.string().min(1, 'Confirm password is required'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const otpSchema = z.object({
  token: z.string().min(1, 'OTP is required').length(6, 'OTP must be 6 digits'),
});