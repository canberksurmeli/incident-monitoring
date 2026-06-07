import { AuthUser, Role } from "@incident/shared";

/** JWT payload: `sub` is the username; `role` gates write access. */
export interface JwtPayload {
  readonly sub: string;
  readonly role: Role;
}

export function toAuthUser(payload: JwtPayload): AuthUser {
  return { username: payload.sub, role: payload.role };
}
