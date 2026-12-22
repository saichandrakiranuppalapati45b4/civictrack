import { describe, it, expect } from "vitest";
import { createVendorSchema } from "./vendor";

describe("createVendorSchema", () => {
  const validPayload = {
    name: "Andhra Civil Infra Pvt Ltd",
    contactPerson: "Ravi Kumar",
    email: "Contact@AndhraCivil.IN",
    phone: "+91 98765 43210",
    licenseNumber: "VMC-LIC-2026-001",
    category: "Civil Infrastructure & Roads",
    rating: 4.5,
    status: "ACTIVE" as const,
  };

  it("accepts a valid contractor/vendor payload and normalizes email", () => {
    const result = createVendorSchema.safeParse(validPayload);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe("contact@andhracivil.in");
      expect(result.data.rating).toBe(4.5);
      expect(result.data.status).toBe("ACTIVE");
    }
  });

  it("applies default rating and status when omitted", () => {
    const { rating: _r, status: _s, ...minimal } = validPayload;
    void _r;
    void _s;
    const result = createVendorSchema.safeParse(minimal);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.rating).toBe(5.0);
      expect(result.data.status).toBe("ACTIVE");
    }
  });

  it("rejects invalid email or missing required fields", () => {
    expect(
      createVendorSchema.safeParse({ ...validPayload, email: "not-an-email" }).success
    ).toBe(false);
    expect(
      createVendorSchema.safeParse({ ...validPayload, name: "" }).success
    ).toBe(false);
    expect(
      createVendorSchema.safeParse({ ...validPayload, licenseNumber: "A" }).success
    ).toBe(false);
  });

  it("rejects ratings outside 0 to 5", () => {
    expect(
      createVendorSchema.safeParse({ ...validPayload, rating: -0.5 }).success
    ).toBe(false);
    expect(
      createVendorSchema.safeParse({ ...validPayload, rating: 5.5 }).success
    ).toBe(false);
  });

  it("rejects invalid status values", () => {
    expect(
      createVendorSchema.safeParse({ ...validPayload, status: "UNKNOWN" }).success
    ).toBe(false);
  });
});
