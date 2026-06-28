/*
 * Shared domain types — mirror the backend Pydantic schemas.
 * Dates arrive as ISO strings over JSON.
 */

export interface Token {
  access_token: string;
  token_type: string;
}

export interface Department {
  id: number;
  name: string;
  description: string | null;
  lead_name: string | null;
  location: string | null;
  is_active: boolean;
  created_at: string;
  employee_count: number;
}

export interface Employee {
  id: number;
  name: string;
  email: string;
  salary: number;
  joining_date: string;
  department_id: number;
  department_name: string | null;
}

export type ProjectStatus = "planning" | "active" | "completed" | "on_hold";

export interface Project {
  id: number;
  name: string;
  description: string | null;
  status: ProjectStatus;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  employee_count: number;
}

/** Generic paginated envelope returned by every list endpoint. */
export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export type SortOrder = "asc" | "desc";

/* ---- Analytics ---- */

export interface AnalyticsSummary {
  total_employees: number;
  total_departments: number;
  total_projects: number;
  average_salary: number;
  highest_salary: number;
  lowest_salary: number;
}

export interface DepartmentCount {
  department: string;
  employee_count: number;
}

export interface SalaryBucket {
  range: string;
  count: number;
}

export interface DepartmentStatusCount {
  active: number;
  inactive: number;
}

export interface YearCount {
  year: number;
  count: number;
}

export interface RecentEmployee {
  name: string;
  email: string;
  department: string | null;
  salary: number;
  joining_date: string;
}

/* ---- Project details: members + tasks ---- */

export interface Member {
  employee_id: number;
  name: string;
  email: string;
  role: string;
  assigned_at: string;
}

export type TaskPriority = "low" | "medium" | "high";
export type TaskStatus =
  | "not_started"
  | "in_progress"
  | "on_hold"
  | "completed";

export interface Task {
  id: number;
  project_id: number;
  assigned_employee_id: number | null;
  assigned_employee_name: string | null;
  title: string;
  description: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  start_date: string | null;
  deadline: string | null;
  estimated_end_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectSummary {
  total_members: number;
  total_tasks: number;
  completed_tasks: number;
  ongoing_tasks: number;
}
