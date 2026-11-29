import { config, assertConfig } from "./config.js";
import { createApp } from "./app.js";
import { pool } from "./db.js";
import { syncAllSources } from "./lib/vacancySync.js";

assertConfig();

const app = createApp();
const server = app.listen(config.port, () => {
  console.log(`Namibia Job Hub API running on http://localhost:${config.port}`);
});

// Optional background check of RSS/API vacancy sources.
if (config.syncIntervalMinutes > 0) {
  const run = () =>
    syncAllSources()
      .then((s) => console.log(`Vacancy sync finished (${s.length} sources)`))
      .catch((e) => console.error("Vacancy sync failed:", e.message));
  setInterval(run, config.syncIntervalMinutes * 60 * 1000);
  console.log(`Vacancy sync every ${config.syncIntervalMinutes} minutes`);
}

const shutdown = () => {
  server.close(() => pool.end().then(() => process.exit(0)));
};
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
