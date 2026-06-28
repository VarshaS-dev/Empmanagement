/*
 * Route guard. If the user has no token, redirect to /login.
 * Otherwise render the nested routes via <Outlet />.
 */
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export default function ProtectedRoute() {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <Outlet /> : <Navigate to="/login" replace />;
}
