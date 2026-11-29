import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import { Admin } from "./auth.js";

const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;
if (!email || !password || password.length < 12) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD (at least 12 characters) in .env first.");
  process.exit(1);
}
await mongoose.connect(process.env.MONGODB_URI ?? "");
const passwordHash = await bcrypt.hash(password, 12);
await Admin.findOneAndUpdate({ email: email.toLowerCase() }, { email, passwordHash }, { upsert: true });
console.log("Admin saved. Now delete ADMIN_PASSWORD from .env.");
await mongoose.disconnect();