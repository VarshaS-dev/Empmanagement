/*
 * Department API calls — one function per backend endpoint.
 * Keeping these here (not inside components) means components stay focused on
 * UI, and the API surface lives in one place.
 */
import api from "./axios";
import type { Department, Page } from "../types";

export interface DepartmentQuery {
  search?: string;
  status?: string;
  page?: number;
  page_size?: number;
  sort_by?: string;
  order?: string;
}

export interface DepartmentPayload {
  name?: string;
  description?: string | null;
  lead_name?: string | null;
  location?: string | null;
  is_active?: boolean;
}

// Undefined params are skipped by Axios when building the query string.
export const getDepartments = (params: DepartmentQuery = {}) =>
  api.get<Page<Department>>("/departments", { params }).then((res) => res.data);

export const createDepartment = (payload: DepartmentPayload) =>
  api.post<Department>("/departments", payload).then((res) => res.data);

export const updateDepartment = (id: number, payload: DepartmentPayload) =>
  api.put<Department>(`/departments/${id}`, payload).then((res) => res.data);

export const deleteDepartment = (id: number) => api.delete(`/departments/${id}`);
