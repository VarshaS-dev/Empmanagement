/*
 * Turns an Axios error into a human-readable string.
 *
 * FastAPI returns errors in two shapes:
 *   - 409/401 etc:  { detail: "Some message" }            (a string)
 *   - 422 validation: { detail: [ { msg, loc, ... }, ...] } (an array)
 * React can't render an array/object directly, so we normalize to text.
 */
import type { AxiosError } from "axios";

interface ValidationItem {
  msg: string;
}

interface ApiErrorData {
  detail?: string | ValidationItem[];
}

export function getErrorMessage(
  err: unknown,
  fallback = "Something went wrong."
): string {
  const detail = (err as AxiosError<ApiErrorData>)?.response?.data?.detail;
  if (Array.isArray(detail)) {
    return detail.map((d) => d.msg).join(", ");
  }
  if (typeof detail === "string") {
    return detail;
  }
  return fallback;
}
