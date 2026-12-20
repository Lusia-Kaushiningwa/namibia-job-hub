// Wrap async route handlers so errors reach the error middleware (Express 4).
export const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export const isHttpsUrl = (value) => {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
};

export const clean = (value, max) => String(value ?? "").trim().slice(0, max);

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
