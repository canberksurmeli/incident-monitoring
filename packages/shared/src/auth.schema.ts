import { z } from "zod";

/**
 * Access roles. `ADMIN` can write (status updates); `VIEWER` is read-only.
 * Shared so backend guards and frontend role-aware UI agree on the values.
 */
export enum Role {
  ADMIN = "ADMIN",
  VIEWER = "VIEWER",
}

export const RoleSchema = z.nativeEnum(Role);

export const LoginBodySchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
});
export type LoginBody = z.infer<typeof LoginBodySchema>;

export const AuthUserSchema = z.object({
  username: z.string().min(1),
  role: RoleSchema,
});
export type AuthUser = z.infer<typeof AuthUserSchema>;

export const LoginResponseSchema = z.object({
  accessToken: z.string().min(1),
  user: AuthUserSchema,
});
export type LoginResponse = z.infer<typeof LoginResponseSchema>;
