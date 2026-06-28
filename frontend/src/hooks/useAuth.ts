/*
 * Convenience hook so components can do `const { login } = useAuth();`
 * instead of importing useContext + AuthContext everywhere.
 */
import { useContext } from "react";
import { AuthContext, type AuthContextValue } from "../context/AuthContext";

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside an <AuthProvider>");
  }
  return ctx;
}
