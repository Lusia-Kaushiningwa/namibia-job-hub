import express from "express";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";
import rateLimit from "express-rate-limit";
import authRoutes from "./routes/auth.js";
import platformRoutes from "./routes/platforms.js";
import reviewRoutes from "./routes/reviews.js";
import categoryRoutes from "./routes/categories.js";
import adminRoutes from "./routes/admin.js";
import cronRoutes from "./routes/cron.js";
import interviewRoutes from "./routes/interview.js";
import { notFound, errorHandler } from "./middleware/error.js";

const app = express();
app.set("trust proxy", 1);
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL || "http://localhost:5173" }));
app.use(express.json({ limit: "100kb" }));
if (process.env.NODE_ENV !== "test") app.use(morgan("dev"));

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.use("/api/auth", rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false }), authRoutes);
app.use("/api/platforms", platformRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/interview", interviewRoutes);
app.use("/api/cron", cronRoutes);

app.use(notFound);
app.use(errorHandler);
export default app;
