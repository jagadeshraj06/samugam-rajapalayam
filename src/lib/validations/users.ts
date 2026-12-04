import { z } from "zod";

export const createUserSchema = z.object({
  email: z.email("Enter a valid email"),
  fullName: z.string().trim().min(1, "Enter a name").max(120),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "VIEWER"]),
  isActive: z.boolean().default(true),
});

export const updateUserSchema = z.object({
  id: z.string().uuid(),
  fullName: z.string().trim().min(1).max(120).optional(),
  role: z.enum(["SUPER_ADMIN", "ADMIN", "VIEWER"]).optional(),
  isActive: z.boolean().optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
