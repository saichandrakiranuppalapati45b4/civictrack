import { NextRequest, NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Vendor, Project } from "@/models";
import { requireAuth, AuthError } from "@/lib/auth/session";
import { createVendorSchema } from "@/lib/validations/vendor";

void [Project];

export async function GET(req: NextRequest) {
  try {
    await requireAuth();
    await connectDB();

    const includeInactive =
      req.nextUrl.searchParams.get("includeInactive") === "true";
    const filter = includeInactive ? {} : { status: "ACTIVE" as const };

    const rawVendors = await Vendor.find(filter)
      .select("name contactPerson email phone licenseNumber category rating status")
      .sort({ name: 1 })
      .lean();

    // Attach active project contract data for each vendor
    const vendorIds = rawVendors.map((v) => v._id);
    const projectAggregates = await Project.aggregate([
      {
        $match: {
          assignedVendor: { $in: vendorIds },
          isDeleted: { $ne: true },
        },
      },
      {
        $group: {
          _id: "$assignedVendor",
          count: { $sum: 1 },
          totalValue: { $sum: "$allocatedBudget" },
        },
      },
    ]);

    const aggMap = new Map(
      projectAggregates.map((a) => [a._id.toString(), { count: a.count, totalValue: a.totalValue }])
    );

    const vendors = rawVendors.map((v) => {
      const agg = aggMap.get(v._id.toString());
      return {
        ...v,
        _id: v._id.toString(),
        assignedProjectsCount: agg ? agg.count : 0,
        totalContractValue: agg ? agg.totalValue : 0,
      };
    });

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

export async function POST(req: NextRequest) {
  try {
    await requireAuth(["ADMIN", "OFFICIAL"]);
    await connectDB();

    const body = await req.json();
    const parsed = createVendorSchema.safeParse(body);

    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || "Invalid vendor data";
      return NextResponse.json(
        {
          success: false,
          error: firstError,
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const existing = await Vendor.findOne({
      licenseNumber: parsed.data.licenseNumber,
    })
      .select("_id")
      .lean();

    if (existing) {
      return NextResponse.json(
        {
          success: false,
          error: "A contractor or vendor with this license number is already registered",
        },
        { status: 409 }
      );
    }

    const created = await Vendor.create({
      ...parsed.data,
      isDemo: false,
    });

    return NextResponse.json(
      {
        success: true,
        vendor: {
          _id: created._id.toString(),
          name: created.name,
          contactPerson: created.contactPerson,
          email: created.email,
          phone: created.phone,
          licenseNumber: created.licenseNumber,
          category: created.category,
          rating: created.rating,
          status: created.status,
          assignedProjectsCount: 0,
          totalContractValue: 0,
        },
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    if (error instanceof AuthError) {
      return NextResponse.json(
        { success: false, error: error.message },
        { status: error.statusCode }
      );
    }
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: number }).code === 11000
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "A contractor or vendor with this license number is already registered",
        },
        { status: 409 }
      );
    }
    console.error("POST /api/vendors error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to register contractor or vendor" },
      { status: 500 }
    );
  }
}
