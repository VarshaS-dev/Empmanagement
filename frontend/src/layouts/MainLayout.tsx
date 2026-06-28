/*
 * The app shell shared by all protected pages:
 *   ┌──────────────────────────────┐
 *   │ Navbar (dark blue)           │
 *   ├────────┬─────────────────────┤
 *   │Sidebar │  content (<Outlet/>) │
 *   │(blue)  │  white background     │
 *   └────────┴─────────────────────┘
 */
import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar";
import Sidebar from "../components/Sidebar";

export default function MainLayout() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />
      <div className="flex flex-1">
        <Sidebar />
        <main className="flex-1 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
