/*
 * Employees page — live test surface for the Employee module.
 *
 *  - add / edit (inline form): name, email, salary, joining date, department
 *  - filters: name search, department, salary range, joining-date range
 *  - server-side PAGINATION + SORTING
 * The list response is an envelope: { items, total, page, page_size, total_pages }.
 */
import {
  useEffect,
  useState,
  type ChangeEvent,
  type Dispatch,
  type FormEvent,
  type ReactNode,
  type SetStateAction,
} from "react";
import Message, { type MessageType } from "../components/Message";
import { getErrorMessage } from "../api/errors";
import { getDepartments } from "../api/departments";
import {
  createEmployee,
  deleteEmployee,
  getEmployees,
  updateEmployee,
  type EmployeeQuery,
} from "../api/employees";
import type { Department, Employee, SortOrder } from "../types";
import IconAction from "../components/IconAction";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";

const PAGE_SIZE = 10;

interface MessageState {
  type: MessageType;
  text: string;
}

export default function Employees() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]); // for the dropdown

  // pagination + sorting state (drives backend query params)
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortBy, setSortBy] = useState("id");
  const [order, setOrder] = useState<SortOrder>("asc");

  // filters (all optional; sent to backend as query params)
  const [search, setSearch] = useState("");
  const [filterDeptId, setFilterDeptId] = useState("");
  const [minSalary, setMinSalary] = useState("");
  const [maxSalary, setMaxSalary] = useState("");
  const [joinFrom, setJoinFrom] = useState("");
  const [joinTo, setJoinTo] = useState("");

  // form fields
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [salary, setSalary] = useState("");
  const [joiningDate, setJoiningDate] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);

  // ui state
  const [message, setMessage] = useState<MessageState | null>(null);
  const [loading, setLoading] = useState(false);

  const showMessage = (type: MessageType, text: string) =>
    setMessage({ type, text });

  const loadEmployees = async () => {
    try {
      // Only include filters that are actually set (omit empty ones).
      const params: EmployeeQuery = {
        page,
        page_size: PAGE_SIZE,
        sort_by: sortBy,
        order,
      };
      if (search) params.search = search;
      if (filterDeptId) params.department_id = Number(filterDeptId);
      if (minSalary) params.min_salary = Number(minSalary);
      if (maxSalary) params.max_salary = Number(maxSalary);
      if (joinFrom) params.join_date_from = joinFrom;
      if (joinTo) params.join_date_to = joinTo;

      const data = await getEmployees(params);
      setEmployees(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch {
      showMessage("error", "Failed to load employees.");
    }
  };

  // Reset to page 1 whenever a filter changes, then the effect re-fetches.
  const onFilterChange =
    (setter: Dispatch<SetStateAction<string>>) =>
    (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setter(e.target.value);
      setPage(1);
    };

  const clearFilters = () => {
    setSearch("");
    setFilterDeptId("");
    setMinSalary("");
    setMaxSalary("");
    setJoinFrom("");
    setJoinTo("");
    setPage(1);
  };

  const loadDepartments = async () => {
    try {
      // getDepartments returns a paginated envelope; the dropdown just needs the
      // items. Request a large page so all active departments are included.
      const data = await getDepartments({ status: "active", page_size: 100 });
      setDepartments(data.items);
    } catch {
      showMessage("error", "Failed to load departments.");
    }
  };

  // Departments only need loading once.
  useEffect(() => {
    loadDepartments();
  }, []);

  // Re-fetch whenever page/sort/filters change (debounced for typing).
  useEffect(() => {
    const timer = setTimeout(loadEmployees, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line
  }, [page, sortBy, order, search, filterDeptId, minSalary, maxSalary, joinFrom, joinTo]);

  const resetForm = () => {
    setName("");
    setEmail("");
    setSalary("");
    setJoiningDate("");
    setDepartmentId("");
    setEditingId(null);
  };

  // Click a column header: same column flips direction, new column starts asc.
  const handleSort = (column: string) => {
    if (sortBy === column) {
      setOrder(order === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setOrder("asc");
    }
    setPage(1); // jump back to first page on a new sort
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const payload = {
        name,
        email,
        salary: Number(salary),
        joining_date: joiningDate,
        department_id: Number(departmentId),
      };
      if (editingId) {
        await updateEmployee(editingId, payload);
        showMessage("success", "Employee updated.");
      } else {
        await createEmployee(payload);
        showMessage("success", "Employee created.");
      }
      resetForm();
      await loadEmployees();
    } catch (err) {
      showMessage("error", getErrorMessage(err, "Operation failed."));
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (emp: Employee) => {
    setEditingId(emp.id);
    setName(emp.name);
    setEmail(emp.email);
    setSalary(String(emp.salary));
    setJoiningDate(emp.joining_date);
    setDepartmentId(String(emp.department_id));
    setMessage(null);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this employee?")) return;
    try {
      await deleteEmployee(id);
      showMessage("success", "Employee deleted.");
      if (editingId === id) resetForm();
      // If we just removed the last row on a page past the first, step back.
      if (employees.length === 1 && page > 1) {
        setPage(page - 1); // triggers reload via effect
      } else {
        await loadEmployees();
      }
    } catch (err) {
      showMessage("error", getErrorMessage(err, "Delete failed."));
    }
  };

  const noDepartments = departments.length === 0;

  return (
    <div>
      <h1 className="text-2xl font-semibold text-brand-blue mb-4">Employees</h1>

      <Message
        type={message?.type}
        text={message?.text}
        onClose={() => setMessage(null)}
      />

      {noDepartments && (
        <Message
          type="info"
          text="No active departments yet. Create (or activate) a department before adding employees."
        />
      )}

      {/* Add / Edit form */}
      <div className="bg-white border border-gray-200 rounded p-4 mb-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-3">
          {editingId ? "Edit Employee" : "Add Employee"}
        </h2>
        <form onSubmit={handleSubmit} className="flex flex-wrap gap-3 items-end">
          <Field label="Name">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="border border-gray-300 rounded px-3 py-2 text-sm w-44"
            />
          </Field>
          <Field label="Email">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="border border-gray-300 rounded px-3 py-2 text-sm w-56"
            />
          </Field>
          <Field label="Salary">
            <input
              type="number"
              min="0"
              step="0.01"
              value={salary}
              onChange={(e) => setSalary(e.target.value)}
              required
              className="border border-gray-300 rounded px-3 py-2 text-sm w-32"
            />
          </Field>
          <Field label="Joining Date">
            <input
              type="date"
              value={joiningDate}
              onChange={(e) => setJoiningDate(e.target.value)}
              required
              className="border border-gray-300 rounded px-3 py-2 text-sm w-40"
            />
          </Field>
          <Field label="Department">
            <select
              value={departmentId}
              onChange={(e) => setDepartmentId(e.target.value)}
              required
              className="border border-gray-300 rounded px-3 py-2 text-sm w-44"
            >
              <option value="">Select department</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </Field>
          <button
            type="submit"
            disabled={loading || noDepartments}
            className="bg-brand-orange hover:bg-brand-orange-dark text-white rounded px-4 py-2 text-sm font-medium disabled:opacity-60"
          >
            {editingId ? "Update" : "Add"}
          </button>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="border border-gray-300 text-gray-700 rounded px-4 py-2 text-sm"
            >
              Cancel
            </button>
          )}
        </form>
      </div>

      {/* Search & filter bar */}
      <div className="bg-white border border-gray-200 rounded p-4 mb-6 flex flex-wrap gap-3 items-end">
        <Field label="Search by name">
          <input
            value={search}
            onChange={onFilterChange(setSearch)}
            placeholder="e.g. Priya"
            className="border border-gray-300 rounded px-3 py-2 text-sm w-44"
          />
        </Field>
        <Field label="Department">
          <select
            value={filterDeptId}
            onChange={onFilterChange(setFilterDeptId)}
            className="border border-gray-300 rounded px-3 py-2 text-sm w-44"
          >
            <option value="">All</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Min salary">
          <input
            type="number"
            min="0"
            value={minSalary}
            onChange={onFilterChange(setMinSalary)}
            className="border border-gray-300 rounded px-3 py-2 text-sm w-28"
          />
        </Field>
        <Field label="Max salary">
          <input
            type="number"
            min="0"
            value={maxSalary}
            onChange={onFilterChange(setMaxSalary)}
            className="border border-gray-300 rounded px-3 py-2 text-sm w-28"
          />
        </Field>
        <Field label="Joined from">
          <input
            type="date"
            value={joinFrom}
            onChange={onFilterChange(setJoinFrom)}
            className="border border-gray-300 rounded px-3 py-2 text-sm w-40"
          />
        </Field>
        <Field label="Joined to">
          <input
            type="date"
            value={joinTo}
            onChange={onFilterChange(setJoinTo)}
            className="border border-gray-300 rounded px-3 py-2 text-sm w-40"
          />
        </Field>
        <button
          type="button"
          onClick={clearFilters}
          className="border border-gray-300 text-gray-700 rounded px-4 py-2 text-sm"
        >
          Clear
        </button>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600 text-left">
            <tr>
              <SortHeader label="ID" column="id" sortBy={sortBy} order={order} onSort={handleSort} className="w-16" />
              <SortHeader label="Name" column="name" sortBy={sortBy} order={order} onSort={handleSort} />
              <th className="px-4 py-2">Email</th>
              <SortHeader label="Salary" column="salary" sortBy={sortBy} order={order} onSort={handleSort} />
              <SortHeader label="Joining Date" column="joining_date" sortBy={sortBy} order={order} onSort={handleSort} />
              <th className="px-4 py-2">Department</th>
              <th className="px-4 py-2 w-32">Actions</th>
            </tr>
          </thead>
          <tbody>
            {employees.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-gray-400">
                  No employees yet.
                </td>
              </tr>
            ) : (
              employees.map((emp) => (
                <tr key={emp.id} className="border-t border-gray-100">
                  <td className="px-4 py-2">{emp.id}</td>
                  <td className="px-4 py-2 font-medium">{emp.name}</td>
                  <td className="px-4 py-2 text-gray-600">{emp.email}</td>
                  <td className="px-4 py-2 text-gray-600">
                    {Number(emp.salary).toLocaleString()}
                  </td>
                  <td className="px-4 py-2 text-gray-600">{emp.joining_date}</td>
                  <td className="px-4 py-2 text-gray-600">
                    {emp.department_name || "—"}
                  </td>
                  <td className="px-4 py-2">
                    <IconAction title="Edit" color="#00618a" onClick={() => handleEdit(emp)}>
                      <EditIcon fontSize="small" />
                    </IconAction>
                    <IconAction title="Delete" color="#dc2626" onClick={() => handleDelete(emp.id)}>
                      <DeleteIcon fontSize="small" />
                    </IconAction>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination controls */}
      <div className="flex items-center justify-between mt-3 text-sm text-gray-600">
        <span>
          {total} employee{total !== 1 ? "s" : ""} • Page {page} of{" "}
          {totalPages || 1}
        </span>
        <div className="flex gap-2">
          <button
            onClick={() => setPage(page - 1)}
            disabled={page <= 1}
            className="border border-gray-300 rounded px-3 py-1 disabled:opacity-50"
          >
            Prev
          </button>
          <button
            onClick={() => setPage(page + 1)}
            disabled={page >= totalPages}
            className="border border-gray-300 rounded px-3 py-1 disabled:opacity-50"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

// Small labeled-field wrapper to keep the form markup tidy.
function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col">
      <label className="text-xs text-gray-600 mb-1">{label}</label>
      {children}
    </div>
  );
}

interface SortHeaderProps {
  label: string;
  column: string;
  sortBy: string;
  order: SortOrder;
  onSort: (column: string) => void;
  className?: string;
}

// Clickable table header that shows the active sort direction.
function SortHeader({
  label,
  column,
  sortBy,
  order,
  onSort,
  className = "",
}: SortHeaderProps) {
  const active = sortBy === column;
  const arrow = active ? (order === "asc" ? " ▲" : " ▼") : "";
  return (
    <th
      onClick={() => onSort(column)}
      className={`px-4 py-2 cursor-pointer select-none hover:text-brand-blue ${className}`}
    >
      {label}
      {arrow}
    </th>
  );
}
