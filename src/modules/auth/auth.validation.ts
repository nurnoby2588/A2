import z from "zod";
import { USER_ROLE } from "./auth.interface";

export const userSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Name is required.")
    .max(150, "Name cannot exceed 150 characters."),
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please provide a valid email address.")
    .max(150, "Email cannot exceed 150 characters."),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters long.")
    .max(128, "Password cannot exceed 128 characters."),
  role: z.enum(USER_ROLE).default(USER_ROLE.attendee),
});

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Please provide a valid email address.")
    .max(150, "Email cannot exceed 150 characters."),
  password: z.string().min(1, "Password is required."),
});
export type IUserPayload = z.infer<typeof userSchema>;
export type ILoginPayload = z.infer<typeof loginSchema>;
