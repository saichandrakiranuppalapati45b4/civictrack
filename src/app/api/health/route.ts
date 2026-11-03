import { NextResponse } from "next/server";
import { checkDatabaseHealth } from "@/lib/mongodb";

export async function GET() {
  const health = await checkDatabaseHealth();

  return NextResponse.json(
    {
      service: "CivicTrack API",
      timestamp: new Date().toISOString(),
      database: health,
    },
    { status: health.isConnected ? 200 : 503 }
  );
}
