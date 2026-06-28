/*
 * Auth context: a single source of truth for "is the user logged in?".
 *
 * It keeps the JWT in React state (so components re-render on login/logout)
 * AND mirrors it to localStorage (so a page refresh keeps you logged in, and
 * the Axios interceptor can read it).
 */
import { createContext, useState, type ReactNode } from "react";
import { loginRequest } from "../api/auth";

export interface AuthContextValue {
  token: string | null;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  // Initialize from localStorage so a refresh doesn't log you out.
  const [token, setToken] = useState<string | null>(() =>
    localStorage.getItem("token")
  );

  const login = async (email: string, password: string) => {
    const data = await loginRequest(email, password);
    localStorage.setItem("token", data.access_token);
    setToken(data.access_token);
  };

  const logout = () => {
    localStorage.removeItem("token");
    setToken(null);
  };

  const value: AuthContextValue = {
    token,
    isAuthenticated: Boolean(token),
    login,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
