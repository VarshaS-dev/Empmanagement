/*
 * Departments page — live test surface for the Department module.
 *
 * Features:
 *  - add / edit (inline form): name, description, lead, location
 *  - search by name + filter by status (backend query params)
 *  - server-side PAGINATION + SORTING (same pattern as Employees)
 *  - employee count per department (Employees column)
 *  - table: ID | Department | Lead | Location | Status | Employees | Actions
 *  - actions: Edit, Delete, Toggle active/inactive
 */
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Message, { type MessageType } from "../components/Message";
import { getErrorMessage } from "../api/errors";
import {
  createDepartment,
  deleteDepartment,
  getDepartments,
  updateDepartment,
} from "../api/departments";
import type { Department, SortOrder } from "../types";
import IconAction from "../components/IconAction";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import ToggleOnIcon from "@mui/icons-material/ToggleOn";
import ToggleOffIcon from "@mui/icons-material/ToggleOff";

const PAGE_SIZE = 10;

interface MessageState {
  type: MessageType;
  text: string;
}

export default function Departments() {
  const [departments, setDepartments] = useState<Department[]>([]);

  // pagination + sorting state (drives backend query params)
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortBy, setSortBy] = useState("id");
  const [order, setOrder] = useState<SortOrder>("asc");

  // form fields
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [leadName, setLeadName] = useState("");
  const [location, setLocation] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);

  // ui state
  const [message, setMessage] = useState<MessageState | null>(null);
  const [loading, setLoading] = useState(false);

  // search & filter
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const showMessage = (type: MessageType, text: string) =>
    setMessage({ type, text });

  const loadDepartments = async () => {
    try {
      const data = await getDepartments({
        search: search || undefined,
        status: statusFilter,
        page,
        page_size: PAGE_SIZE,
        sort_by: sortBy,
        order,
      });
      setDepartments(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch {
      showMessage("error", "Failed to load departments.");
    }
  };

  // Re-fetch whenever search/status/page/sort changes (debounced for typing).
  useEffect(() => {
    const timer = setTimeout(loadDepartments, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line
  }, [search, statusFilter, page, sortBy, order]);

  const resetForm = () => {
    setName("");
    setDescription("");
    setLeadName("");
    setLocation("");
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
    setPage(1);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);
    try {
      const payload = {
        name,
        description: description || null,
        lead_name: leadName || null,
        location: location || null,
      };
      if (editingId) {
        await updateDepartment(editingId, payload);
        showMessage("success", "Department updated.");
      } else {
        await createDepartment(payload);
        showMessage("success", "Department created.");
      }
      resetForm();
      await loadDepartments();
    } catch (err) {
      showMessage("error", getErrorMessage(err, "Operation failed."));
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (dept: Department) => {
    setEditingId(dept.id);
    setName(dept.name);
    setDescription(dept.description || "");
    setLeadName(dept.lead_name || "");
    setLocation(dept.location || "");
    setMessage(null);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this department?")) return;
    try {
      await deleteDepartment(id);
      showMessage("success", "Department deleted.");
      if (editingId === id) resetForm();
      if (departments.length === 1 && page > 1) {
        setPage(page - 1); // step back if we removed the last row on this page
      } else {
        await loadDepartments();
      }
    } catch (err) {
      showMessage("error", getErrorMessage(err, "Delete failed."));
    }
  };

  // Toggle = a partial PUT that flips is_active.
  const handleToggle = async (dept: Department) => {
    const newState = !dept.is_active;
    try {
      await updateDepartment(dept.id, { is_active: newState });
      showMessage(
        "success",
        `Department ${newState ? "activated" : "deactivated"}.`
      );
      await loadDepartments();
    } catch (err) {
      showMessage("error", getErrorMessage(err, "Status change failed."));
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold text-brand-blue mb-4">Departments</h1>

      <Message
        type={message?.type}
        text={message?.text}
        onClose={() => setMessage(null)}
      />

      {/* Add / Edit form */}
      <div className="bg-white border border-gray-200 rounded p-4 mb-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-3">
          {editingId ? "Edit Department" : "Add Department"}
        </h2>
        <form onSubmit={handleSubmit} className="flex flex-wrap gap-3 items-end">
          <Field label="Name">
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="border border-gray-300 rounded px-3 py-2 text-sm w-48"
            />
          </Field>
          <Field label="Description">
            <input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="border border-gray-300 rounded px-3 py-2 text-sm w-56"
            />
          </Field>
          <Field label="Lead Name">
            <input
              value={leadName}
              onChange={(e) => setLeadName(e.target.value)}
              className="border border-gray-300 rounded px-3 py-2 text-sm w-44"
            />
          </Field>
          <Field label="Location">
            <input
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              className="border border-gray-300 rounded px-3 py-2 text-sm w-44"
            />
          </Field>
          <button
            type="submit"
            disabled={loading}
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
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="e.g. Engineering"
            className="border border-gray-300 rounded px-3 py-2 text-sm w-56"
          />
        </Field>
        <Field label="Status">
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="border border-gray-300 rounded px-3 py-2 text-sm w-40"
          >
            <option value="all">All</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
          </select>
        </Field>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600 text-left">
            <tr>
              <SortHeader label="ID" column="id" sortBy={sortBy} order={order} onSort={handleSort} className="w-16" />
              <SortHeader label="Department" column="name" sortBy={sortBy} order={order} onSort={handleSort} />
              <th className="px-4 py-2">Lead</th>
              <th className="px-4 py-2">Location</th>
              <th className="px-4 py-2 w-24">Status</th>
              <th className="px-4 py-2 w-24">Employees</th>
              <th className="px-4 py-2 w-56">Actions</th>
            </tr>
          </thead>
          <tbody>
            {departments.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-gray-400">
                  No departments found.
                </td>
              </tr>
            ) : (
              departments.map((d) => (
                <tr key={d.id} className="border-t border-gray-100">
                  <td className="px-4 py-2">{d.id}</td>
                  <td className="px-4 py-2 font-medium">{d.name}</td>
                  <td className="px-4 py-2 text-gray-600">{d.lead_name || "—"}</td>
                  <td className="px-4 py-2 text-gray-600">{d.location || "—"}</td>
                  <td className="px-4 py-2">
                    <span
                      className={d.is_active ? "text-green-700" : "text-gray-500"}
                    >
                      {d.is_active ? "Active" : "Inactive"}
                    </span>
                  </td>
                  <td className="px-4 py-2 text-gray-600">{d.employee_count}</td>
                  <td className="px-4 py-2">
                    <IconAction title="Edit" color="#00618a" onClick={() => handleEdit(d)}>
                      <EditIcon fontSize="small" />
                    </IconAction>
                    <IconAction title="Delete" color="#dc2626" onClick={() => handleDelete(d.id)}>
                      <DeleteIcon fontSize="small" />
                    </IconAction>
                    <IconAction
                      title={d.is_active ? "Deactivate" : "Activate"}
                      color="#f29111"
                      onClick={() => handleToggle(d)}
                    >
                      {d.is_active ? (
                        <ToggleOnIcon fontSize="small" />
                      ) : (
                        <ToggleOffIcon fontSize="small" />
                      )}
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
          {total} department{total !== 1 ? "s" : ""} • Page {page} of{" "}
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

// Small labeled-field wrapper to keep the form/search markup tidy.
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
