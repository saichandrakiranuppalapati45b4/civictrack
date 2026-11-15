import { NextResponse } from "next/server";
import { connectDB } from "@/lib/db";
import { Vendor, Project } from "@/models";
import { requireAuth, AuthError } from "@/lib/auth/session";

void [Project];

export async function GET() {
  try {
    await requireAuth();
    await connectDB();

    const rawVendors = await Vendor.find({ status: "ACTIVE" })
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
