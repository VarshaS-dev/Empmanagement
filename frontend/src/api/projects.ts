/*
 * Project API calls — one function per backend endpoint.
 */
import api from "./axios";
import type { Member, Page, Project, ProjectSummary } from "../types";

export interface ProjectQuery {
  search?: string;
  status?: string;
  page?: number;
  page_size?: number;
  sort_by?: string;
  order?: string;
}

export interface ProjectPayload {
  name?: string;
  description?: string | null;
  status?: string;
  start_date?: string | null;
  end_date?: string | null;
  is_active?: boolean;
}

export const getProjects = (params: ProjectQuery = {}) =>
  api.get<Page<Project>>("/projects", { params }).then((res) => res.data);

export const getProject = (id: number) =>
  api.get<Project>(`/projects/${id}`).then((res) => res.data);

export const getProjectSummary = (id: number) =>
  api.get<ProjectSummary>(`/projects/${id}/summary`).then((res) => res.data);

export const createProject = (payload: ProjectPayload) =>
  api.post<Project>("/projects", payload).then((res) => res.data);

export const updateProject = (id: number, payload: ProjectPayload) =>
  api.put<Project>(`/projects/${id}`, payload).then((res) => res.data);

export const deleteProject = (id: number) => api.delete(`/projects/${id}`);

// --- Membership (with roles) ---
export const getMembers = (projectId: number) =>
  api.get<Member[]>(`/projects/${projectId}/members`).then((res) => res.data);

export const addMember = (projectId: number, employeeId: number, role: string) =>
  api
    .post<Member>(`/projects/${projectId}/members`, {
      employee_id: employeeId,
      role,
    })
    .then((res) => res.data);

export const updateMemberRole = (
  projectId: number,
  employeeId: number,
  role: string
) =>
  api
    .patch<Member>(`/projects/${projectId}/members/${employeeId}`, { role })
    .then((res) => res.data);

export const removeMember = (projectId: number, employeeId: number) =>
  api.delete(`/projects/${projectId}/members/${employeeId}`);
