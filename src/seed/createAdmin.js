/**
 * Creates the first (or an additional) admin account from the
 * ADMIN_EMAIL / ADMIN_PASSWORD / ADMIN_NAME values in .env.
 *
 * Usage: npm run create-admin
 *
 * There is intentionally no public registration endpoint — admins are
 * only ever created via this script (or directly in the database),
 * per "No customer login or registration" in the requirements.
 */
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("../config/db");
const Admin = require("../models/Admin");

async function run() {
  const { ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;

  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD in your .env file first.");
    process.exit(1);
  }

  await connectDB();

  const existing = await Admin.findOne({ email: ADMIN_EMAIL.toLowerCase() });
  if (existing) {
    console.log(`An admin with email "${ADMIN_EMAIL}" already exists.`);
    await mongoose.disconnect();
    process.exit(0);
  }

  const admin = await Admin.create({
    name: ADMIN_NAME || "3AZOZA Admin",
    email: ADMIN_EMAIL,
    password: ADMIN_PASSWORD, // hashed automatically by the pre-save hook
  });

  console.log(`Admin created: ${admin.email}`);
  await mongoose.disconnect();
  process.exit(0);
}

run().catch((error) => {
  console.error("Admin creation failed:", error);
  process.exit(1);
});
