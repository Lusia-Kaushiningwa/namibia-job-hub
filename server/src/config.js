import "dotenv/config";

// Read once at start-up. Everything else imports `config` from here.
export const config = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 4000,
  databaseUrl: process.env.DATABASE_URL,
  databaseSsl: process.env.DATABASE_SSL === "true",
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  clientUrls: (process.env.CLIENT_URL || "http://localhost:5173")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean),
  syncIntervalMinutes: Number(process.env.SYNC_INTERVAL_MINUTES) || 0,
  // Only for automated tests that fetch from a local mock server.
  allowPrivateFetch: process.env.ALLOW_PRIVATE_FETCH === "true",
};

export function assertConfig() {
  const problems = [];
  if (!config.databaseUrl) problems.push("DATABASE_URL is not set");
  if (!config.jwtSecret || config.jwtSecret.length < 16)
    problems.push("JWT_SECRET must be set and at least 16 characters long");
  if (problems.length) {
    throw new Error("Invalid configuration:\n - " + problems.join("\n - "));
  }
}
