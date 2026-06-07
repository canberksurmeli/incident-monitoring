import { type AuthUser, type LoginResponse, LoginResponseSchema, Role } from "@incident/shared";
import { createContext, type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import { apiRequest, UNAUTHORIZED_EVENT } from "../lib/api-client";
import { tokenStore } from "../lib/token-store";

interface AuthContextValue {
  readonly user: AuthUser | null;
  readonly isAuthenticated: boolean;
  readonly isAdmin: boolean;
  login(username: string, password: string): Promise<void>;
  logout(): void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => tokenStore.getUser());

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    const handler = () => logout();
    window.addEventListener(UNAUTHORIZED_EVENT, handler);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, handler);
  }, [logout]);

  const login = useCallback(async (username: string, password: string) => {
    const result: LoginResponse = await apiRequest("/auth/login", {
      method: "POST",
      body: { username, password },
      schema: LoginResponseSchema,
    });
    tokenStore.set(result.accessToken, result.user);
    setUser(result.user);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isAuthenticated: user !== null,
      isAdmin: user?.role === Role.ADMIN,
      login,
      logout,
    }),
    [user, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
