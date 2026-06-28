/*
 * Central route table.
 *
 * - /login and /register are public.
 * - Everything else is wrapped by ProtectedRoute (requires a token) and then
 *   by MainLayout (navbar + sidebar + content area).
 */
import { Navigate, Route, Routes } from "react-router-dom";

import MainLayout from "../layouts/MainLayout";
import Analytics from "../pages/Analytics";
import Departments from "../pages/Departments";
import Employees from "../pages/Employees";
import Projects from "../pages/Projects";
import ProjectDetails from "../pages/ProjectDetails";
import Login from "../pages/Login";
import Register from "../pages/Register";
import ProtectedRoute from "./ProtectedRoute";

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* Protected + shared layout */}
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route path="/" element={<Analytics />} />
          <Route path="/departments" element={<Departments />} />
          <Route path="/employees" element={<Employees />} />
          <Route path="/projects" element={<Projects />} />
          <Route path="/projects/:id" element={<ProjectDetails />} />
        </Route>
      </Route>

      {/* Unknown path -> home */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
