import { describe, it, expect } from "vitest";
import {
  hashPassword,
  verifyPassword,
  signSessionToken,
  verifySessionToken,
  SessionPayload,
} from "./session";

describe("Auth & Session Security", () => {
  it("should hash and verify passwords using bcrypt", async () => {
    const rawPassword = "SecurePassword2026!";
    const hashed = await hashPassword(rawPassword);

    expect(hashed).not.toBe(rawPassword);
    expect(hashed.startsWith("$2")).toBe(true);

    const matches = await verifyPassword(rawPassword, hashed);
    expect(matches).toBe(true);

    const wrong = await verifyPassword("WrongPassword", hashed);
    expect(wrong).toBe(false);
  });

  it("should sign and verify valid JWT tokens with jose", async () => {
    const payload: SessionPayload = {
      userId: "64f1234567890abcdef12345",
      email: "official.demo@civictrack.gov",
      name: "Jane Officer",
      role: "OFFICIAL",
      department: "Public Works",
    };

    const token = await signSessionToken(payload);
    expect(typeof token).toBe("string");
    expect(token.split(".").length).toBe(3);

    const verified = await verifySessionToken(token);
    expect(verified).not.toBeNull();
    expect(verified?.email).toBe(payload.email);
    expect(verified?.role).toBe("OFFICIAL");
    expect(verified?.department).toBe("Public Works");
  });

  it("should reject tampered or invalid JWT tokens", async () => {
    const invalidToken = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.tampered.signature";
    const verified = await verifySessionToken(invalidToken);
    expect(verified).toBeNull();
  });
});
