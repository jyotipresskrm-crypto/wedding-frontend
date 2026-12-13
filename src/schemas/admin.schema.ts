import { z } from "zod";

export const createAdminUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required")
    .max(100, "Name must be under 100 characters"),
  email: z
    .string()
    .trim()
    .min(1, "Email is required")
    .email("Enter a valid email address"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(100, "Password is too long"),
  maxAlbums: z.coerce
    .number()
    .int("Max albums must be a whole number")
    .min(0, "Max albums cannot be negative"),
  maxStorageMb: z.coerce
    .number()
    .int("Max storage must be a whole number")
    .min(0, "Max storage cannot be negative"),
  planExpiresAt: z.string().trim(),
  adminNote: z.string().trim().max(500, "Note must be under 500 characters"),
});

export const updateUserPlanSchema = z.object({
  maxAlbums: z.coerce
    .number()
    .int("Max albums must be a whole number")
    .min(0, "Max albums cannot be negative"),
  maxStorageMb: z.coerce
    .number()
    .int("Max storage must be a whole number")
    .min(0, "Max storage cannot be negative"),
  planExpiresAt: z.string().trim(),
  adminNote: z.string().trim().max(500, "Note must be under 500 characters"),
});

export type CreateAdminUserFormValues = z.infer<typeof createAdminUserSchema>;
export type UpdateUserPlanFormValues = z.infer<typeof updateUserPlanSchema>;
