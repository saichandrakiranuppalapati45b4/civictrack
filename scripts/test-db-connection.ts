import fs from "fs";
import path from "path";

// Load .env.local if present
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

import mongoose from "mongoose";
import { checkDatabaseHealth } from "../src/lib/mongodb";

async function run() {
  const timeout = setTimeout(() => {
    console.error("Database health check timed out after 8000ms");
    process.exit(1);
  }, 8000);

  try {
    console.log("Checking database connectivity via checkDatabaseHealth()...");
    const result = await checkDatabaseHealth();
    console.log("Result:", JSON.stringify(result, null, 2));
    clearTimeout(timeout);
    await mongoose.disconnect();
    process.exit(result.isConnected ? 0 : 1);
  } catch (err) {
    clearTimeout(timeout);
    console.error("Health check error:", err);
    try {
      await mongoose.disconnect();
    } catch {
      // ignore
    }
    process.exit(1);
  }
}

run();
