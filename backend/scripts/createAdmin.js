require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("../models/User");

async function main() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME || "JobTracker Admin";

  if (!email || !password) {
    throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in .env");
  }

  await mongoose.connect(process.env.MONGO_URI);
  const hashed = await bcrypt.hash(password, 10);

  const user = await User.findOneAndUpdate(
    { email: email.toLowerCase().trim() },
    { name, email: email.toLowerCase().trim(), password: hashed, role: "admin" },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );

  console.log(`Admin ready: ${user.email}`);
  await mongoose.disconnect();
}

main().catch(err => {
  console.error("Admin setup failed:", err.message);
  process.exit(1);
});
