/*
 * App root.
 *  - BrowserRouter enables client-side routing.
 *  - AuthProvider makes auth state available everywhere.
 *  - AppRoutes declares the actual pages.
 */
import { BrowserRouter } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import AppRoutes from "./routes/AppRoutes";

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
