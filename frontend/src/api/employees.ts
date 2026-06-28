/*
 * Employee API calls — one function per backend endpoint.
 */
import api from "./axios";
import type { Employee, Page } from "../types";

export interface EmployeeQuery {
  page?: number;
  page_size?: number;
  sort_by?: string;
  order?: string;
  search?: string;
  department_id?: number;
  min_salary?: number;
  max_salary?: number;
  join_date_from?: string;
  join_date_to?: string;
}

export interface EmployeePayload {
  name?: string;
  email?: string;
  salary?: number;
  joining_date?: string;
  department_id?: number;
}

export const getEmployees = (params: EmployeeQuery = {}) =>
  api.get<Page<Employee>>("/employees", { params }).then((res) => res.data);

export const createEmployee = (payload: EmployeePayload) =>
  api.post<Employee>("/employees", payload).then((res) => res.data);

export const updateEmployee = (id: number, payload: EmployeePayload) =>
  api.put<Employee>(`/employees/${id}`, payload).then((res) => res.data);

export const deleteEmployee = (id: number) => api.delete(`/employees/${id}`);
