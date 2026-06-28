/*
 * Analytics API calls — one per backend endpoint.
 */
import api from "./axios";
import type {
  AnalyticsSummary,
  DepartmentCount,
  DepartmentStatusCount,
  RecentEmployee,
  SalaryBucket,
  YearCount,
} from "../types";

export const getAnalyticsSummary = () =>
  api.get<AnalyticsSummary>("/analytics/summary").then((res) => res.data);

export const getEmployeesPerDepartment = () =>
  api
    .get<DepartmentCount[]>("/analytics/employees-per-department")
    .then((res) => res.data);

export const getSalaryDistribution = () =>
  api.get<SalaryBucket[]>("/analytics/salary-distribution").then((res) => res.data);

export const getDepartmentStatus = () =>
  api
    .get<DepartmentStatusCount>("/analytics/department-status")
    .then((res) => res.data);

export const getEmployeesPerYear = () =>
  api.get<YearCount[]>("/analytics/employees-per-year").then((res) => res.data);

export const getRecentEmployees = () =>
  api.get<RecentEmployee[]>("/analytics/recent-employees").then((res) => res.data);
