import { Router, type NextFunction, type Request, type Response } from "express";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import rateLimit from "express-rate-limit";
import crypto from "node:crypto";
import { Resend } from "resend";

export const Admin = mongoose.model("Admin", new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true },
  passwordHash: { type: String, required: true },
  resetHash: String, // SHA-256 of the emailed token; the token itself is never stored
  resetExpires: Date,
}));

// Stop the server at startup if the secret is missing or weak
export function checkConfig() {
  const s = process.env.JWT_SECRET;
  if (!s || s.length < 32) {
    console.error("JWT_SECRET must be set in .env and be at least 32 characters.");
    process.exit(1);
  }
}

export const authRouter = Router();

// Only 10 login attempts per 15 minutes from one address
const limiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false });

authRouter.post("/login", limiter, async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};
    if (typeof email !== "string" || typeof password !== "string") {
      return res.status(400).json({ error: "Email and password are required" });
    }
    const admin = await Admin.findOne({ email: email.toLowerCase() });
    const ok = admin ? await bcrypt.compare(password, admin.passwordHash) : false;
    if (!admin || !ok) return res.status(401).json({ error: "Invalid email or password" });
    const token = jwt.sign({ sub: admin.id }, process.env.JWT_SECRET!, { expiresIn: "2h" });
    res.json({ token });
  } catch (e) {
    next(e);
  }
});

const sha256 = (v: string) => crypto.createHash("sha256").update(v).digest("hex");
const resetLimiter = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: true, legacyHeaders: false });

async function sendResetEmail(to: string, link: string) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    if (process.env.NODE_ENV !== "production") console.log(`\nPassword reset link (dev only): ${link}\n`);
    else console.error("RESEND_API_KEY is not set, so the reset email was not sent.");
    return;
  }
  const { error } = await new Resend(key).emails.send({
    from: process.env.MAIL_FROM || "Portfolio <onboarding@resend.dev>",
    to,
    subject: "Reset your admin password",
    text: `Use this link to reset your password. It works for 15 minutes:\n\n${link}\n\nIf you did not ask for this, ignore this email.`,
  });
  if (error) console.error("Reset email failed:", error.message);
}

// Always answers the same way, so nobody can use it to find out which emails exist
authRouter.post("/forgot", resetLimiter, async (req, res, next) => {
  try {
    const email = typeof req.body?.email === "string" ? req.body.email.toLowerCase() : "";
    const admin = email ? await Admin.findOne({ email }) : null;
    if (admin) {
      const token = crypto.randomBytes(32).toString("hex");
      admin.resetHash = sha256(token);
      admin.resetExpires = new Date(Date.now() + 15 * 60 * 1000);
      await admin.save();
      const base = process.env.SITE_URL || "http://localhost:5173";
      await sendResetEmail(admin.email, `${base}/admin/reset?token=${token}`);
    }
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

authRouter.post("/reset", resetLimiter, async (req, res, next) => {
  try {
    const { token, password } = req.body ?? {};
    if (typeof token !== "string" || typeof password !== "string" || password.length < 12) {
      return res.status(400).json({ error: "A valid link and a password of at least 12 characters are required" });
    }
    const admin = await Admin.findOne({ resetHash: sha256(token), resetExpires: { $gt: new Date() } });
    if (!admin) return res.status(400).json({ error: "This reset link is invalid or has expired" });
    admin.passwordHash = await bcrypt.hash(password, 12);
    admin.resetHash = undefined;
    admin.resetExpires = undefined;
    await admin.save();
    res.json({ ok: true });
  } catch (e) {
    next(e);
  }
});

// Put this in front of any route that only the admin may use
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  try {
    jwt.verify(token, process.env.JWT_SECRET!);
    next();
  } catch {
    res.status(401).json({ error: "Unauthorized" });
  }
}