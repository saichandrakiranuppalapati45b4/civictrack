import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { User } from "@/models";
import { requireAuth, AuthError } from "@/lib/auth/session";

export async function GET(request: NextRequest) {
  try {
    await requireAuth();
    await connectDB();

    const { searchParams } = new URL(request.url);
    const all = searchParams.get("all") === "true";

    const query = all
      ? { isActive: true }
      : { isActive: true, role: { $in: ["ADMIN" as const, "OFFICIAL" as const] } };

    const officials = await User.find(query)
      .select("name email department role")
      .sort({ name: 1 })
      .lean();

    return NextResponse.json({
      success: true,
      officials,
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }
    console.error("GET /api/officials error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to retrieve officials" },
      { status: 500 }
    );
  }
}
