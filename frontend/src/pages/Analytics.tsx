/*
 * Analytics Dashboard (home page).
 *
 * Read-only. Every number/chart comes from a backend SQL aggregation; React
 * only renders. All six datasets are fetched in parallel on mount.
 */
import { useEffect, useState, type ReactNode } from "react";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
  type ChartOptions,
} from "chart.js";
import { Bar, Doughnut } from "react-chartjs-2";

import Message from "../components/Message";
import {
  getAnalyticsSummary,
  getDepartmentStatus,
  getEmployeesPerDepartment,
  getEmployeesPerYear,
  getRecentEmployees,
  getSalaryDistribution,
} from "../api/analytics";
import type {
  AnalyticsSummary,
  DepartmentCount,
  DepartmentStatusCount,
  RecentEmployee,
  SalaryBucket,
  YearCount,
} from "../types";

// Register the Chart.js pieces we use (bars + doughnut).
ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

// Theme colors.
const BLUE = "#00618a";
const ORANGE = "#f29111";

const fmt = (n: number) =>
  Number(n).toLocaleString(undefined, { maximumFractionDigits: 0 });

const barOptions: ChartOptions<"bar"> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
};

const doughnutOptions: ChartOptions<"doughnut"> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { position: "bottom" } },
};

export default function Analytics() {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [empPerDept, setEmpPerDept] = useState<DepartmentCount[]>([]);
  const [salaryDist, setSalaryDist] = useState<SalaryBucket[]>([]);
  const [deptStatus, setDeptStatus] = useState<DepartmentStatusCount | null>(null);
  const [perYear, setPerYear] = useState<YearCount[]>([]);
  const [recent, setRecent] = useState<RecentEmployee[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([
      getAnalyticsSummary(),
      getEmployeesPerDepartment(),
      getSalaryDistribution(),
      getDepartmentStatus(),
      getEmployeesPerYear(),
      getRecentEmployees(),
    ])
      .then(([s, epd, sd, ds, py, re]) => {
        setSummary(s);
        setEmpPerDept(epd);
        setSalaryDist(sd);
        setDeptStatus(ds);
        setPerYear(py);
        setRecent(re);
      })
      .catch(() => setError("Failed to load analytics."));
  }, []);

  if (error) {
    return (
      <div>
        <h1 className="text-2xl font-semibold text-brand-blue mb-4">
          Analytics Dashboard
        </h1>
        <Message type="error" text={error} onClose={() => setError("")} />
      </div>
    );
  }

  if (!summary || !deptStatus) {
    return (
      <div>
        <h1 className="text-2xl font-semibold text-brand-blue mb-4">
          Analytics Dashboard
        </h1>
        <p className="text-sm text-gray-500">Loading…</p>
      </div>
    );
  }

  const cards = [
    { label: "Total Employees", value: fmt(summary.total_employees) },
    { label: "Total Departments", value: fmt(summary.total_departments) },
    { label: "Total Projects", value: fmt(summary.total_projects) },
    { label: "Average Salary", value: fmt(summary.average_salary) },
    { label: "Highest Salary", value: fmt(summary.highest_salary) },
    { label: "Lowest Salary", value: fmt(summary.lowest_salary) },
  ];

  const empPerDeptData = {
    labels: empPerDept.map((d) => d.department),
    datasets: [
      {
        label: "Employees",
        data: empPerDept.map((d) => d.employee_count),
        backgroundColor: BLUE,
      },
    ],
  };

  const salaryDistData = {
    labels: salaryDist.map((s) => s.range),
    datasets: [
      {
        label: "Employees",
        data: salaryDist.map((s) => s.count),
        backgroundColor: ORANGE,
      },
    ],
  };

  const deptStatusData = {
    labels: ["Active", "Inactive"],
    datasets: [
      {
        data: [deptStatus.active, deptStatus.inactive],
        backgroundColor: [BLUE, ORANGE],
      },
    ],
  };

  const perYearData = {
    labels: perYear.map((y) => String(y.year)),
    datasets: [
      {
        label: "Employees",
        data: perYear.map((y) => y.count),
        backgroundColor: BLUE,
      },
    ],
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold text-brand-blue mb-4">
        Analytics Dashboard
      </h1>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
        {cards.map((c) => (
          <div key={c.label} className="bg-white border border-gray-200 rounded p-4">
            <div className="text-xs text-gray-500 mb-1">{c.label}</div>
            <div className="text-2xl font-semibold text-brand-blue">{c.value}</div>
          </div>
        ))}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <ChartCard title="Employees per Department">
          <Bar data={empPerDeptData} options={barOptions} />
        </ChartCard>
        <ChartCard title="Salary Distribution">
          <Bar data={salaryDistData} options={barOptions} />
        </ChartCard>
        <ChartCard title="Active vs Inactive Departments">
          <Doughnut data={deptStatusData} options={doughnutOptions} />
        </ChartCard>
        <ChartCard title="Employees Joined per Year">
          <Bar data={perYearData} options={barOptions} />
        </ChartCard>
      </div>

      {/* Recent employees table */}
      <div className="bg-white border border-gray-200 rounded overflow-hidden">
        <div className="px-4 py-3 text-sm font-semibold text-gray-700 border-b border-gray-100">
          Recently Joined Employees
        </div>
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600 text-left">
            <tr>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Email</th>
              <th className="px-4 py-2">Department</th>
              <th className="px-4 py-2">Salary</th>
              <th className="px-4 py-2">Joining Date</th>
            </tr>
          </thead>
          <tbody>
            {recent.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-6 text-center text-gray-400">
                  No employees yet.
                </td>
              </tr>
            ) : (
              recent.map((e) => (
                <tr key={e.email} className="border-t border-gray-100">
                  <td className="px-4 py-2 font-medium">{e.name}</td>
                  <td className="px-4 py-2 text-gray-600">{e.email}</td>
                  <td className="px-4 py-2 text-gray-600">{e.department || "—"}</td>
                  <td className="px-4 py-2 text-gray-600">{fmt(e.salary)}</td>
                  <td className="px-4 py-2 text-gray-600">{e.joining_date}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// White card with a title and a fixed-height chart area (charts need a sized
// parent because we disable maintainAspectRatio).
function ChartCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="bg-white border border-gray-200 rounded p-4">
      <div className="text-sm font-semibold text-gray-700 mb-3">{title}</div>
      <div className="h-64">{children}</div>
    </div>
  );
}
