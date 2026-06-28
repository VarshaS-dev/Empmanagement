/*
 * Auth API calls.
 *
 * IMPORTANT: the backend /auth/login uses OAuth2PasswordRequestForm, which
 * expects FORM-encoded data with fields `username` and `password` (NOT JSON).
 * We use URLSearchParams so Axios sends Content-Type:
 * application/x-www-form-urlencoded automatically.
 */
import api from "./axios";
import type { Token } from "../types";

export async function loginRequest(
  email: string,
  password: string
): Promise<Token> {
  const body = new URLSearchParams();
  body.append("username", email); // backend treats username as the email
  body.append("password", password);

  const { data } = await api.post<Token>("/auth/login", body);
  return data; // { access_token, token_type }
}

// Registration uses a normal JSON body (unlike login's form-encoding).
export async function registerRequest(email: string, password: string) {
  const { data } = await api.post("/auth/register", { email, password });
  return data; // the created user (no password)
}
