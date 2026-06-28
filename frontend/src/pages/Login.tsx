/*
 * Login page (public). Submits email + password to the backend, stores the
 * returned JWT via AuthContext, then navigates to the dashboard.
 */
import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Message from "../components/Message";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../api/errors";

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  // Success message passed from the Register page after a successful signup.
  const [info, setInfo] = useState(
    (location.state as { message?: string } | null)?.message ?? ""
  );

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      await login(email, password);
      navigate("/"); // success -> dashboard
    } catch (err) {
      setError(getErrorMessage(err, "Login failed. Check your credentials."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="bg-white border border-gray-200 rounded w-full max-w-sm p-6">
        <h1 className="text-xl font-semibold text-brand-blue mb-1">Sign in</h1>
        <p className="text-sm text-gray-500 mb-4">Employee Management System</p>

        <Message type="success" text={info} onClose={() => setInfo("")} />
        <Message type="error" text={error} onClose={() => setError("")} />

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <label className="text-sm text-gray-700">
            Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="mt-1 w-full border border-gray-300 rounded px-3 py-2 text-sm"
            />
          </label>

          <label className="text-sm text-gray-700">
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="mt-1 w-full border border-gray-300 rounded px-3 py-2 text-sm"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="bg-brand-orange hover:bg-brand-orange-dark text-white rounded py-2 text-sm font-medium disabled:opacity-60"
          >
            {loading ? "Signing in..." : "Sign in"}
          </button>
        </form>

        <p className="text-sm text-gray-600 mt-4 text-center">
          Don't have an account?{" "}
          <Link
            to="/register"
            className="text-brand-orange hover:underline font-medium"
          >
            Create one
          </Link>
        </p>
      </div>
    </div>
  );
}
