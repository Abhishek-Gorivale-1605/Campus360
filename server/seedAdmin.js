require("dotenv").config();
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const User = require("./models/User");

// Creates a default Admin account for first-time login if no admin exists yet
async function seedAdmin() {
  await connectDB();

  const email = "admin@campus360.edu";
  const existing = await User.findOne({ email });

  if (existing) {
    console.log(`Admin user already exists: ${email}`);
  } else {
    const passwordHash = await bcrypt.hash("admin123", 10);
    await User.create({
      name: "System Admin",
      email,
      passwordHash,
      role: "admin",
    });
    console.log(`Created default admin: ${email} (password: admin123)`);
  }

  await mongoose.disconnect();
}

seedAdmin().catch((err) => {
  console.error("Failed to seed admin:", err.message);
  process.exit(1);
});
