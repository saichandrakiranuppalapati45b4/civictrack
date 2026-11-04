import { describe, it, expect, afterEach, vi } from "vitest";
import mongoose from "mongoose";
import { connectMongoDB, checkDatabaseHealth } from "./mongodb";

describe("MongoDB Connection & Health Utilities", () => {
  const originalEnv = process.env.MONGODB_URI;

  afterEach(() => {
    process.env.MONGODB_URI = originalEnv;
    vi.restoreAllMocks();
  });

  it("should throw an informative error if MONGODB_URI is not configured", async () => {
    delete process.env.MONGODB_URI;

    await expect(connectMongoDB()).rejects.toThrow(
      "Missing MONGODB_URI environment variable"
    );
  });

  it("should return a clean health check object without exposing sensitive credentials on connection error", async () => {
    process.env.MONGODB_URI =
      "mongodb+srv://admin_user:super_secret_password@cluster0.mongodb.net/civictrack?retryWrites=true";

    // Simulate connection failure containing URI credentials
    vi.spyOn(mongoose, "connect").mockRejectedValueOnce(
      new Error(
        "connect ECONNREFUSED mongodb+srv://admin_user:super_secret_password@cluster0.mongodb.net/civictrack"
      )
    );

    const health = await checkDatabaseHealth();
    expect(health.isConnected).toBe(false);
    expect(health.status).toBe("disconnected");
    expect(health.databaseName.toLowerCase()).toBe("civictrack");
    expect(health.error).toBeDefined();

    // Ensure the sensitive password was sanitized
    expect(health.error).not.toContain("super_secret_password");
    expect(health.error).toContain("****");
  });

  it("should return isConnected: true when database is connected", async () => {
    process.env.MONGODB_URI = "mongodb://localhost:27017/civictrack";

    vi.spyOn(mongoose, "connect").mockResolvedValueOnce(mongoose);

    Object.defineProperty(mongoose.connection, "readyState", {
      value: 1,
      configurable: true,
      writable: true,
    });
    Object.defineProperty(mongoose.connection, "name", {
      value: "civictrack",
      configurable: true,
      writable: true,
    });
    Object.defineProperty(mongoose.connection, "db", {
      value: {
        command: vi.fn().mockResolvedValueOnce({ ok: 1 }),
      },
      configurable: true,
      writable: true,
    });

    const health = await checkDatabaseHealth();
    expect(health.isConnected).toBe(true);
    expect(health.status).toBe("connected");
    expect(health.databaseName.toLowerCase()).toBe("civictrack");
    expect(typeof health.latencyMs).toBe("number");
  });
});
