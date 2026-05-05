import bcrypt from "bcryptjs";
import { User } from "../models/User.js";

export async function ensureLocalAdmin() {
  const email = "admin@foodrescue.local";
  const existing = await User.findOne({ email });

  if (existing) {
    return existing;
  }

  const passwordHash = await bcrypt.hash("admin12345", 12);

  const admin = await User.create({
    name: "Local Admin",
    email,
    passwordHash,
    role: "admin",
    phone: "0000000000",
    address: "Food Rescue Network Local Office",
    isActive: true
  });

  console.log("Default admin created: admin@foodrescue.local / admin12345");
  return admin;
}
