export const notFound = (_req, res) => res.status(404).json({ error: "Not found." });

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err.code === "LIMIT_FILE_SIZE") return res.status(400).json({ error: "Image must be 2 MB or smaller." });
  if (err.code === "23505") return res.status(409).json({ error: "This record already exists." }); // unique violation
  const status = err.status || 500;
  if (status === 500) console.error(err);
  res.status(status).json({ error: status === 500 ? "Something went wrong on our side." : err.message });
}
