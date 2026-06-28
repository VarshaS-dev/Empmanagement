/*
 * Projects page — overview list.
 *
 *  - add / edit (inline form): name, description, status, start/end dates
 *  - search by name + filter by status
 *  - server-side pagination + sorting
 *  - actions: Edit, Delete, View Project (-> /projects/:id details page)
 *
 * Member/task management lives on the Project Details page.
 */
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import Message, { type MessageType } from "../components/Message";
import { getErrorMessage } from "../api/errors";
import {
  createProject,
  deleteProject,
  getProjects,
  updateProject,
} from "../api/projects";
import type { Project, SortOrder } from "../types";
import IconAction from "../components/IconAction";
import EditIcon from "@mui/icons-material/Edit";
import DeleteIcon from "@mui/icons-material/Delete";
import VisibilityIcon from "@mui/icons-material/Visibility";

const PAGE_SIZE = 10;

interface MessageState {
  type: MessageType;
  text: string;
}

// Allowed statuses + their display labels (kept in one place).
const STATUS_OPTIONS: { value: string; label: string }[] = [
  { value: "planning", label: "Planning" },
  { value: "active", label: "Active" },
  { value: "completed", label: "Completed" },
  { value: "on_hold", label: "On hold" },
];
const statusLabel = (s: string) =>
  STATUS_OPTIONS.find((o) => o.value === s)?.label || s;

export default function Projects() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<Project[]>([]);

  // pagination + sorting
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortBy, setSortBy] = useState("id");
  const [order, setOrder] = useState<SortOrder>("asc");

  // filters
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  // form fields
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [statusValue, setStatusValue] = useState("planning");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [editingId, setEditingId] = useState<number | null>(null);

  // ui state
  const [message, setMessage] = useState<MessageState | null>(null);
  const [loading, setLoading] = useState(false);

  const showMessage = (type: MessageType, text: string) =>
    setMessage({ type, text });

  const loadProjects = async () => {
    try {
      const data = await getProjects({
        search: search || undefined,
        status: statusFilter,
        page,
        page_size: PAGE_SIZE,
        sort_by: sortBy,
        order,
      });
      setProjects(data.items);
      setTotal(data.total);
      setTotalPages(data.total_pages);
    } catch {
      showMessage("error", "Failed to load projects.");
    }
  };

  useEffect(() => {
    const timer = setTimeout(loadProjects, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line
  }, [search, statusFilter, page, sortBy, order]);

  const resetForm = () => {
    setName("");
    setDescription("");
    setStatusValue("planning");
    setStartDate("");
    setEndDate("");
    setEditingId(null);
  };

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
        status: statusValue,
        start_date: startDate || null,
        end_date: endDate || null,
      };
      if (editingId) {
        await updateProject(editingId, payload);
        showMessage("success", "Project updated.");
      } else {
        await createProject(payload);
        showMessage("success", "Project created.");
      }
      resetForm();
      await loadProjects();
    } catch (err) {
      showMessage("error", getErrorMessage(err, "Operation failed."));
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (p: Project) => {
    setEditingId(p.id);
    setName(p.name);
    setDescription(p.description || "");
    setStatusValue(p.status);
    setStartDate(p.start_date || "");
    setEndDate(p.end_date || "");
    setMessage(null);
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm("Delete this project?")) return;
    try {
      await deleteProject(id);
      showMessage("success", "Project deleted.");
      if (editingId === id) resetForm();
      if (projects.length === 1 && page > 1) {
        setPage(page - 1);
      } else {
        await loadProjects();
      }
    } catch (err) {
      showMessage("error", getErrorMessage(err, "Delete failed."));
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-semibold text-brand-blue mb-4">Projects</h1>

      <Message
        type={message?.type}
        text={message?.text}
        onClose={() => setMessage(null)}
      />

      {/* Add / Edit form */}
      <div className="bg-white border border-gray-200 rounded p-4 mb-6">
        <h2 className="text-sm font-semibold text-gray-700 mb-3">
          {editingId ? "Edit Project" : "Add Project"}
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
          <Field label="Status">
            <select
              value={statusValue}
              onChange={(e) => setStatusValue(e.target.value)}
              className="border border-gray-300 rounded px-3 py-2 text-sm w-40"
            >
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Start Date">
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="border border-gray-300 rounded px-3 py-2 text-sm w-40"
            />
          </Field>
          <Field label="End Date">
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="border border-gray-300 rounded px-3 py-2 text-sm w-40"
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
            placeholder="e.g. Website"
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
            {STATUS_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </Field>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-gray-600 text-left">
            <tr>
              <SortHeader label="ID" column="id" sortBy={sortBy} order={order} onSort={handleSort} className="w-16" />
              <SortHeader label="Name" column="name" sortBy={sortBy} order={order} onSort={handleSort} />
              <SortHeader label="Status" column="status" sortBy={sortBy} order={order} onSort={handleSort} className="w-32" />
              <SortHeader label="Start" column="start_date" sortBy={sortBy} order={order} onSort={handleSort} />
              <th className="px-4 py-2">End</th>
              <th className="px-4 py-2 w-24">Members</th>
              <th className="px-4 py-2 w-36">Actions</th>
            </tr>
          </thead>
          <tbody>
            {projects.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-6 text-center text-gray-400">
                  No projects found.
                </td>
              </tr>
            ) : (
              projects.map((p) => (
                <tr key={p.id} className="border-t border-gray-100">
                  <td className="px-4 py-2">{p.id}</td>
                  <td className="px-4 py-2 font-medium">{p.name}</td>
                  <td className="px-4 py-2 text-gray-600">
                    {statusLabel(p.status)}
                  </td>
                  <td className="px-4 py-2 text-gray-600">
                    {p.start_date || "—"}
                  </td>
                  <td className="px-4 py-2 text-gray-600">{p.end_date || "—"}</td>
                  <td className="px-4 py-2 text-gray-600">{p.employee_count}</td>
                  <td className="px-4 py-2">
                    <IconAction title="View Project" color="#00618a" onClick={() => navigate(`/projects/${p.id}`)}>
                      <VisibilityIcon fontSize="small" />
                    </IconAction>
                    <IconAction title="Edit" color="#f29111" onClick={() => handleEdit(p)}>
                      <EditIcon fontSize="small" />
                    </IconAction>
                    <IconAction title="Delete" color="#dc2626" onClick={() => handleDelete(p.id)}>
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
          {total} project{total !== 1 ? "s" : ""} • Page {page} of{" "}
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
