/*
 * Left sidebar (dark blue) with navigation links.
 * NavLink automatically gets an "active" state we style with the orange accent.
 * Add a new entry here when we add a page.
 */
import { NavLink } from "react-router-dom";

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

const links: NavItem[] = [
  { to: "/", label: "Analytics Dashboard", end: true },
  { to: "/departments", label: "Departments" },
  { to: "/employees", label: "Employees" },
  { to: "/projects", label: "Projects" },
];

export default function Sidebar() {
  return (
    <aside className="bg-brand-blue text-white w-56 p-4">
      <nav className="flex flex-col gap-1">
        {links.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.end}
            className={({ isActive }) =>
              `px-3 py-2 rounded text-sm ${
                isActive
                  ? "bg-brand-orange text-white"
                  : "hover:bg-brand-blue-dark"
              }`
            }
          >
            {link.label}
          </NavLink>
        ))}
      </nav>
    </aside>
  );
}
