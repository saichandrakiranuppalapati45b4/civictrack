import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Vendor } from "@/models";
import { requireAuth, AuthError } from "@/lib/auth/session";

export async function GET() {
  try {
    await requireAuth();
    await connectDB();

    const vendors = await Vendor.find({ status: "ACTIVE" })
      .select("name contactPerson email phone category rating")
      .sort({ name: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      vendors,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("GET /api/vendors error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to retrieve vendors" },
      { status: 500 }
    );
  }
}
