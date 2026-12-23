import { z } from "zod";

export const getUserParamsSchema = z.object({
  id: z.string().min(1, "User ID is required"),
});

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  email: z.string().email("Invalid email format").optional(),
  mobileNumber: z.string().regex(/^[6-9]\d{9}$/, "Invalid 10-digit Indian mobile number").optional(),
  photoUrl: z.string().optional(),
  dob: z.string().optional(),
  stateId: z.union([z.string(), z.number()]).optional(),
  cityId: z.union([z.string(), z.number()]).optional(),
  categoryId: z.union([z.string(), z.number()]).optional(),
});

export const adminCreateUserSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email("Invalid email format").optional(),
  phone: z.string().optional(),
  mobileNumber: z.string().optional(),
  password: z.string().min(6).optional(),
  role: z.string().optional(),
  roles: z.array(z.string()).optional(),
  permissions: z.array(z.string()).optional(),
  status: z.string().optional(),
  isActive: z.boolean().optional(),
  city: z.string().optional(),
});

export const adminUpdateUserSchema = adminCreateUserSchema.partial();
