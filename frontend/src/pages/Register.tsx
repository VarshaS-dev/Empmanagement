/*
 * Register page (public). Creates a new account via POST /auth/register, then
 * redirects to /login with a success message so the user can sign in.
 *
 * Validation:
 *  - email format (HTML type=email + backend EmailStr)
 *  - password >= 8 chars (matches backend rule)
 *  - password confirmation must match (client-side only)
 */
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import Message from "../components/Message";
import { registerRequest } from "../api/auth";
import { getErrorMessage } from "../api/errors";

export default function Register() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError("");

    // Client-side validation (fast feedback before hitting the API).
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await registerRequest(email, password);
      // Success -> send them to login with a one-time success banner.
      navigate("/login", {
        state: { message: "Account created successfully. Please sign in." },
      });
    } catch (err) {
      // e.g. 409 if the email is already registered, or 422 validation.
      setError(getErrorMessage(err, "Registration failed."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="bg-white border border-gray-200 rounded w-full max-w-sm p-6">
        <h1 className="text-xl font-semibold text-brand-blue mb-1">
          Create account
        </h1>
        <p className="text-sm text-gray-500 mb-4">Employee Management System</p>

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

          <label className="text-sm text-gray-700">
            Confirm password
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              required
              className="mt-1 w-full border border-gray-300 rounded px-3 py-2 text-sm"
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="bg-brand-orange hover:bg-brand-orange-dark text-white rounded py-2 text-sm font-medium disabled:opacity-60"
          >
            {loading ? "Creating account..." : "Create account"}
          </button>
        </form>

        <p className="text-sm text-gray-600 mt-4 text-center">
          Already have an account?{" "}
          <Link
            to="/login"
            className="text-brand-orange hover:underline font-medium"
          >
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
