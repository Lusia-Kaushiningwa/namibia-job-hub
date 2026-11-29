import { HttpError } from "../middleware/errors.js";

// Reads a numeric id from a route parameter, or answers "not found".
export function parseId(value) {
  const id = Number(value);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) throw new HttpError(404, "Not found");
  return id;
}

// Query-string values can be arrays or objects; only accept plain strings.
export const str = (v, max = 100) => (typeof v === "string" ? v.trim().slice(0, max) : "");
