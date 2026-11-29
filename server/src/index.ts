import "dotenv/config";
import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import { z } from "zod";
import mongoose from "mongoose";
import { authRouter, requireAuth, checkConfig } from "./auth.js";

const Project = mongoose.model("Project", new mongoose.Schema({
  title: { type: String, required: true }, problem: String, stack: [String], live: String, repo: String,
}, { timestamps: true }));

const app = express();
// In production, only the listed website addresses may call this API (comma separated in CORS_ORIGIN)
const origins = (process.env.CORS_ORIGIN ?? "").split(",").map((o) => o.trim()).filter(Boolean);
app.use(cors({ origin: origins.length ? origins : process.env.NODE_ENV !== "production" }), express.json());

// Wraps an async route so any error goes to the error handler instead of crashing the server
const route = (fn: (req: Request, res: Response) => Promise<unknown>) =>
  (req: Request, res: Response, next: NextFunction) => fn(req, res).catch(next);

app.get("/api/health", (_req, res) =>
  res.json({ ok: true, db: mongoose.connection.readyState === 1 ? "connected" : "not connected" }));

app.use("/api/auth", authRouter);
app.get("/api/admin/check", requireAuth, (_req, res) => res.json({ ok: true }));

app.get("/api/projects", route(async (_req, res) => {
  res.json(await Project.find().sort({ createdAt: -1 }));
}));

// Only these fields are accepted; anything else is rejected
const ProjectInput = z.object({
  title: z.string().trim().min(1).max(120),
  problem: z.string().trim().max(1000).default(""),
  stack: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  live: z.string().url().optional(),
  repo: z.string().url().optional(),
}).strict();

function parseProject(body: unknown, res: Response) {
  const r = ProjectInput.safeParse(body);
  if (!r.success) {
    res.status(400).json({ error: "Invalid data", details: r.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) });
    return null;
  }
  return r.data;
}

app.post("/api/projects", requireAuth, route(async (req, res) => {
  const data = parseProject(req.body, res);
  if (!data) return;
  res.status(201).json(await Project.create(data));
}));

app.put("/api/projects/:id", requireAuth, route(async (req, res) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: "Invalid id" });
  const data = parseProject(req.body, res);
  if (!data) return;
  const updated = await Project.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  if (!updated) return res.status(404).json({ error: "Not found" });
  res.json(updated);
}));

app.delete("/api/projects/:id", requireAuth, route(async (req, res) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ error: "Invalid id" });
  const deleted = await Project.findByIdAndDelete(id);
  if (!deleted) return res.status(404).json({ error: "Not found" });
  res.status(204).end();
}));

app.use((_req, res) => res.status(404).json({ error: "Not found" }));
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err.message);
  res.status(500).json({ error: "Something went wrong" });
});

checkConfig();
const port = Number(process.env.PORT) || 4000;
mongoose.connect(process.env.MONGODB_URI ?? "")
  .then(() => app.listen(port, () => console.log(`API on :${port}`)))
  .catch((e) => { console.error("MongoDB connection failed:", e.message); process.exit(1); });