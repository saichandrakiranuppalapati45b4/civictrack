import fs from "fs";
import path from "path";
import mongoose from "mongoose";

// Load environment variables from .env.local if present
const envPath = path.resolve(process.cwd(), ".env.local");
if (fs.existsSync(envPath)) {
  const content = fs.readFileSync(envPath, "utf-8");
  content.split("\n").forEach((line) => {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith("#")) {
      const [key, ...values] = trimmed.split("=");
      if (key && values.length > 0) {
        const val = values.join("=").replace(/^["']|["']$/g, "").trim();
        if (!process.env[key.trim()]) {
          process.env[key.trim()] = val;
        }
      }
    }
  });
}

// Import database connection and models
import { connectMongoDB } from "../src/lib/mongodb";
import { User, UserRole } from "../src/models/User";
import { hashPassword, verifyPassword } from "../src/lib/auth/session";

interface TargetUser {
  name: string;
  email: string;
  role: UserRole;
  department: string;
}

const TARGET_USERS: TargetUser[] = [
  {
    name: "Municipal System Administrator",
    email: "admin@civictrack.gov",
    role: "ADMIN",
    department: "Executive Municipal Administration",
  },
  {
    name: "John Vance",
    email: "official.infrastructure@civictrack.gov",
    role: "OFFICIAL",
    department: "Civil Roads & Bridges",
  },
  {
    name: "Sarah Jenkins",
    email: "staff.zone1@civictrack.gov",
    role: "FIELD_STAFF",
    department: "Municipal Field Inspection Unit",
  },
];

async function seedUsers() {
  console.log("==================================================");
  console.log("CIVICTRACK DEMONSTRATION USER SEEDER");
  console.log("==================================================");

  // Read password from DEMO_USER_PASSWORD (or ADMIN_PASSWORD as fallback)
  const demoPassword =
    process.env.DEMO_USER_PASSWORD || process.env.ADMIN_PASSWORD;

  if (!demoPassword) {
    console.error(
      "ERROR: DEMO_USER_PASSWORD environment variable is not defined."
    );
    console.error(
      "Please set DEMO_USER_PASSWORD before running this script."
    );
    process.exit(1);
  }

  // Connect to MongoDB Atlas (civictrack database)
  console.log("Connecting to database: civictrack...");
  await connectMongoDB();
  console.log("Connected successfully.\n");

  const results: {
    email: string;
    role: string;
    status: "CREATED" | "ALREADY_EXISTS";
    authVerified: boolean;
  }[] = [];

  for (const target of TARGET_USERS) {
    const normalizedEmail = target.email.toLowerCase().trim();

    // Check if user already exists
    const existingUser = await User.findOne({ email: normalizedEmail });

    if (existingUser) {
      console.log(
        `[STATUS] Account already exists: ${normalizedEmail} (Role: ${existingUser.role}) — Record preserved without modification.`
      );

      // Verify authentication for existing user
      const isAuthValid = await verifyPassword(
        demoPassword,
        existingUser.passwordHash
      );

      results.push({
        email: normalizedEmail,
        role: existingUser.role,
        status: "ALREADY_EXISTS",
        authVerified: isAuthValid,
      });
    } else {
      // Hash password using exact same algorithm (bcryptjs 10 rounds) as session module
      const passwordHash = await hashPassword(demoPassword);

      // Create new user with all required schema fields
      const newUser = await User.create({
        name: target.name,
        email: normalizedEmail,
        passwordHash,
        role: target.role,
        department: target.department,
        isActive: true,
      });

      console.log(
        `[STATUS] Account created: ${normalizedEmail} (Role: ${newUser.role}, Department: ${newUser.department})`
      );

      // Verify authentication using exact login verification function
      const isAuthValid = await verifyPassword(
        demoPassword,
        newUser.passwordHash
      );

      results.push({
        email: normalizedEmail,
        role: newUser.role,
        status: "CREATED",
        authVerified: isAuthValid,
      });
    }
  }

  console.log("\n==================================================");
  console.log("ACCOUNT VERIFICATION REPORT");
  console.log("==================================================");

  for (const r of results) {
    console.log(
      `- User: ${r.email}\n  Role: ${r.role}\n  Status: ${r.status}\n  Login Authentication Verified: ${r.authVerified ? "YES (Valid)" : "NO (Password Mismatch)"}`
    );
  }

  console.log("==================================================");

  // Disconnect cleanly
  await mongoose.disconnect();
  console.log("Disconnected cleanly from MongoDB.");
}

seedUsers().catch(async (err) => {
  console.error("Seeding failed with error:", err.message);
  try {
    await mongoose.disconnect();
  } catch {
    // Ignore disconnect error on failure
  }
  process.exit(1);
});
