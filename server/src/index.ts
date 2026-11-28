import "dotenv/config";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";

const Project = mongoose.model("Project", new mongoose.Schema({
  title: { type: String, required: true }, problem: String, stack: [String], live: String, repo: String,
}, { timestamps: true }));

const app = express();
app.use(cors(), express.json());

app.get("/api/health", (_req, res) => res.json({ ok: true }));
app.get("/api/projects", async (_req, res) => res.json(await Project.find().sort({ createdAt: -1 })));

const port = Number(process.env.PORT) || 4000;
mongoose.connect(process.env.MONGODB_URI ?? "")
  .then(() => app.listen(port, () => console.log(`API on :${port}`)))
  .catch((e) => { console.error("MongoDB connection failed:", e.message); process.exit(1); });
