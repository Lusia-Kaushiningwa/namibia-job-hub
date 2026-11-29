import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";
import { config } from "./config.js";
import { errorHandler, notFound } from "./middleware/errors.js";
import authRoutes from "./routes/auth.js";
import websiteRoutes from "./routes/websites.js";
import categoryRoutes from "./routes/categories.js";
import trackingRoutes from "./routes/tracking.js";
import submissionRoutes from "./routes/submissions.js";
import contactRoutes from "./routes/contact.js";
import adminRoutes from "./routes/admin/index.js";

export function createApp() {
  const app = express();

  // Behind a hosting proxy (Render, Railway...) so rate limiting sees real IPs.
  if (config.nodeEnv === "production") app.set("trust proxy", 1);

  app.use(helmet()); // secure HTTP headers
  app.use(
    cors({
      // Only the configured React app(s) may call the API from a browser.
      origin: (origin, cb) => cb(null, !origin || config.clientUrls.includes(origin)),
    })
  );
  app.use(express.json({ limit: "100kb" }));

  app.use(
    "/api",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      limit: 600,
      standardHeaders: true,
      legacyHeaders: false,
      skip: () => config.nodeEnv === "test",
    })
  );

  app.get("/api/health", (req, res) => res.json({ status: "ok" }));
  app.use("/api/auth", authRoutes);
  app.use("/api/websites", websiteRoutes);
  app.use("/api/categories", categoryRoutes);
  app.use("/api/tracking", trackingRoutes);
  app.use("/api/submissions", submissionRoutes);
  app.use("/api/contact", contactRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api", notFound);

  // Optional: if the React app has been built (client/dist) serve it from here,
  // so the whole project can be deployed as a single service.
  const here = path.dirname(fileURLToPath(import.meta.url));
  const dist = path.resolve(here, "../../client/dist");
  if (fs.existsSync(path.join(dist, "index.html"))) {
    app.use(express.static(dist));
    app.use((req, res) => res.sendFile(path.join(dist, "index.html")));
  }

  app.use(errorHandler);
  return app;
}
