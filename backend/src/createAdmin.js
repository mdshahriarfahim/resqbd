// Usage:  npm run create-admin
// Creates ONE admin account (email + password). Phone is optional. No demo data is added.
import "dotenv/config";
import readline from "readline";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import User from "./models/User.js";

const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });

const ask = (q) => new Promise((resolve) => rl.question(q, (a) => resolve(a.trim())));

// password question: characters are not shown while typing
const askHidden = (q) =>
  new Promise((resolve) => {
    const out = rl.output;
    const original = rl._writeToOutput;
    rl._writeToOutput = function (s) {
      if (s.startsWith(q)) out.write(s);
    };
    rl.question(q, (a) => {
      rl._writeToOutput = original;
      out.write("\n");
      resolve(a);
    });
  });

const finish = async (code = 0) => {
  rl.close();
  await mongoose.disconnect();
  process.exit(code);
};
const fail = async (msg) => {
  console.error(`\n${msg}`);
  await finish(1);
};

await connectDB();
console.log("\n=== ResQBD: create admin account ===\n");

const name = await ask("Admin name: ");
if (name.length < 2) await fail("Name is required.");

const email = (await ask("Email: ")).toLowerCase();
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) await fail("Enter a valid email like admin@example.com.");

const phone = await ask("Phone (optional, press Enter to skip): ");
if (phone && !/^01\d{9}$/.test(phone)) await fail("Phone must look like 01712345678, or leave it empty.");

// Is this email (or phone) already used?
const existing = await User.findOne({ $or: [{ email }, ...(phone ? [{ phone }] : [])] });
if (existing) {
  if (existing.role === "ADMIN") await fail("An admin with this email/phone already exists.");
  const yes = (await ask(`This email/phone already exists as ${existing.role}. Make this user ADMIN? (y/N): `)).toLowerCase();
  if (yes !== "y") await fail("Cancelled. Nothing changed.");
  existing.role = "ADMIN";
  existing.isActive = true;
  await existing.save();
  console.log(`\nDone. ${existing.name} is now an ADMIN. Sign in with their existing password.`);
  await finish(0);
}

const password = await askHidden("Password (min 6 characters): ");
if (password.length < 6) await fail("Password must be at least 6 characters.");
const confirm = await askHidden("Confirm password: ");
if (password !== confirm) await fail("Passwords do not match.");

await User.create({
  name,
  email,
  phone: phone || undefined,
  role: "ADMIN",
  passwordHash: await User.hashPassword(password),
});

console.log(`\nAdmin created. Sign in with email ${email} and the password you just set.`);
await finish(0);