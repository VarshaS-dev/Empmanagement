/*
 * Task API calls (separate from project CRUD, mirroring the backend router).
 */
import api from "./axios";
import type { Task, TaskStatus } from "../types";

export interface TaskPayload {
  title?: string;
  description?: string | null;
  assigned_employee_id?: number | null;
  priority?: string;
  status?: string;
  start_date?: string | null;
  deadline?: string | null;
  estimated_end_date?: string | null;
}

export const getTasks = (projectId: number) =>
  api.get<Task[]>(`/projects/${projectId}/tasks`).then((res) => res.data);

export const createTask = (projectId: number, payload: TaskPayload) =>
  api.post<Task>(`/projects/${projectId}/tasks`, payload).then((res) => res.data);

export const updateTask = (taskId: number, payload: TaskPayload) =>
  api.put<Task>(`/tasks/${taskId}`, payload).then((res) => res.data);

export const updateTaskStatus = (taskId: number, status: TaskStatus) =>
  api.patch<Task>(`/tasks/${taskId}/status`, { status }).then((res) => res.data);

export const deleteTask = (taskId: number) => api.delete(`/tasks/${taskId}`);
