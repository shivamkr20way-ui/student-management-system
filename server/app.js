import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import express from "express";
import helmet from "helmet";
import mongoose from "mongoose";
import { rateLimit } from "express-rate-limit";
import authRouter from "./routes/auth.js";
import studentRouter from "./routes/students.js";
import errorHandler from "./middleware/errorHandler.js";

const app = express();
const clientBuild = fileURLToPath(new URL("../client/dist/", import.meta.url));

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many authentication attempts. Try again later." },
});

app.disable("x-powered-by");
app.set("trust proxy", process.env.TRUST_PROXY === "true" ? 1 : false);
app.use(helmet());
app.use(express.json({ limit: "10kb" }));

app.get("/api/health", (req, res) => {
  const connected = mongoose.connection.readyState === 1;
  return res.status(connected ? 200 : 503).json({
    status: connected ? "ok" : "unavailable",
    database: connected ? "connected" : "disconnected",
  });
});

app.use("/api/auth", authLimiter, authRouter);
app.use("/api/students", studentRouter);
app.use("/api", (req, res) => res.status(404).json({ message: "API route not found" }));

if (existsSync(clientBuild)) {
  app.use(express.static(clientBuild));
  app.get("/{*path}", (req, res, next) => {
    res.sendFile(path.join(clientBuild, "index.html"), (error) => {
      if (error) next(error);
    });
  });
}

app.use((req, res) => res.status(404).json({ message: "Route not found" }));
app.use(errorHandler);

export default app;
