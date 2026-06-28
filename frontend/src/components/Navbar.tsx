/*
 * Top navbar (dark blue). Shows the app title and a Logout button.
 */
import { useAuth } from "../hooks/useAuth";

export default function Navbar() {
  const { logout } = useAuth();

  return (
    <header className="bg-brand-blue text-white h-14 flex items-center justify-between px-6">
      <span className="font-semibold text-lg">Employee Management System</span>
      <button
        onClick={logout}
        className="bg-brand-orange hover:bg-brand-orange-dark text-white text-sm px-3 py-1.5 rounded"
      >
        Logout
      </button>
    </header>
  );
}
