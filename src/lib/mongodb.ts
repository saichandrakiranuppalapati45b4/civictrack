import dns from "dns";
import mongoose from "mongoose";

const DATABASE_NAME = process.env.MONGODB_DB_NAME || "CivicTrack";

/**
 * Bootstrap DNS resolvers to public servers (Google, Cloudflare).
 * Required in WSL2 and certain CI environments where the default system
 * resolver cannot perform SRV lookups for MongoDB Atlas connection strings.
 * Called both at module load and inside connectMongoDB() to guarantee the
 * setting is active regardless of Next.js module evaluation order.
 */
function ensureDnsBootstrap(): void {
  try {
    if (typeof dns.setServers === "function") {
      const current = dns.getServers();
      const hasPublic = current.some(
        (s) => s === "8.8.8.8" || s === "1.1.1.1"
      );
      if (!hasPublic) {
        dns.setServers(["8.8.8.8", "1.1.1.1", "8.8.4.4"]);
      }
    }
  } catch {
    // Fallback to default resolver if restricted
  }
}

// Run at module load for standalone scripts
ensureDnsBootstrap();

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = globalThis.mongooseCache || {
  conn: null,
  promise: null,
};

if (!globalThis.mongooseCache) {
  globalThis.mongooseCache = cached;
}

/**
 * Establishes and caches a production-ready connection to MongoDB using Mongoose.
 * Uses globalThis to prevent duplicate connections during Next.js hot module reloading.
 */
export async function connectMongoDB(): Promise<typeof mongoose> {
  ensureDnsBootstrap();
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error(
      "Missing MONGODB_URI environment variable. Please configure it in .env.local or your production environment settings."
    );
  }

  // If connection is already open and valid
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    const opts: mongoose.ConnectOptions = {
      bufferCommands: false,
      dbName: DATABASE_NAME,
      maxPoolSize: process.env.NODE_ENV === "production" ? 10 : 5,
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 45000,
    };

    cached.promise = mongoose
      .connect(uri, opts)
      .then((mongooseInstance) => {
        return mongooseInstance;
      })
      .catch((error) => {
        cached.promise = null;
        throw error;
      });
  }

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null;
    throw error;
  }

  return cached.conn;
}

export interface DatabaseHealthStatus {
  isConnected: boolean;
  status: "connected" | "connecting" | "disconnecting" | "disconnected";
  readyState: number;
  databaseName: string;
  latencyMs?: number;
  error?: string;
}

/**
 * Reusable database health-check utility.
 * Verifies connection status, database name, and availability without exposing credentials.
 */
export async function checkDatabaseHealth(): Promise<DatabaseHealthStatus> {
  try {
    const startTime = Date.now();
    await connectMongoDB();
    const readyState = mongoose.connection.readyState;

    const stateMap: Record<number, DatabaseHealthStatus["status"]> = {
      0: "disconnected",
      1: "connected",
      2: "connecting",
      3: "disconnecting",
    };

    const status = stateMap[readyState] || "disconnected";
    const isConnected = readyState === 1;

    let latencyMs: number | undefined;

    if (isConnected && mongoose.connection.db) {
      await mongoose.connection.db.command({ ping: 1 });
      latencyMs = Date.now() - startTime;
    }

    return {
      isConnected,
      status,
      readyState,
      databaseName: mongoose.connection.name || DATABASE_NAME,
      latencyMs,
    };
  } catch (err) {
    const errorMessage =
      err instanceof Error ? err.message : "Unknown connection failure";

    // Clean any potential credential leaks from error strings
    const sanitizedError = errorMessage.replace(
      /\/\/([^:]+):([^@]+)@/g,
      "//$1:****@"
    );

    return {
      isConnected: false,
      status: "disconnected",
      readyState: mongoose.connection.readyState || 0,
      databaseName: DATABASE_NAME,
      error: sanitizedError,
    };
  }
}

// Re-export connectDB as an alias for complete backward compatibility
export const connectDB = connectMongoDB;
export default connectMongoDB;
