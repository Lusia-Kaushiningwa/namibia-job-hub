import { ZodError } from "zod";

export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export function notFound(req, res) {
  res.status(404).json({ error: "Not found" });
}

// Express 5 forwards errors from async handlers here automatically.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: "Please check the highlighted fields.",
      details: err.issues.map((i) => ({ field: i.path.join("."), message: i.message })),
    });
  }
  // Malformed JSON body
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Request body is not valid JSON." });
  }
  // PostgreSQL error codes
  if (err.code === "23505") {
    return res.status(409).json({ error: "That record already exists." });
  }
  if (err.code === "23503") {
    return res.status(400).json({ error: "A referenced record does not exist." });
  }
  if (err.code === "22P02" || err.code === "22003") {
    return res.status(400).json({ error: "Invalid value in request." });
  }
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server." });
}
