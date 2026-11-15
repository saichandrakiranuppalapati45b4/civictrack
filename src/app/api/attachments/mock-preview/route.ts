import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const key = searchParams.get("key") || "Field Evidence";
  const filename = key.split("/").pop() || "evidence-attachment";

  const isVideo = filename.endsWith(".mp4") || filename.endsWith(".mov");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400" viewBox="0 0 600 400" fill="none">
    <rect width="600" height="400" fill="#F0F7FF"/>
    <rect x="20" y="20" width="560" height="360" rx="16" fill="#FFFFFF" stroke="#BAE6FD" stroke-width="2"/>
    <circle cx="300" cy="160" r="50" fill="#E0F2FE"/>
    ${
      isVideo
        ? `<polygon points="288,140 288,180 322,160" fill="#0284C7"/>`
        : `<path d="M280 145 C280 142, 282 140, 285 140 L315 140 C318 140, 320 142, 320 145 L320 175 C320 178, 318 180, 315 180 L285 180 C282 180, 280 178, 280 175 Z" stroke="#0284C7" stroke-width="3" fill="none"/>
           <circle cx="292" cy="152" r="3" fill="#0284C7"/>
           <polyline points="283,172 295,160 305,170 312,163 318,172" stroke="#0284C7" stroke-width="2" fill="none"/>`
    }
    <text x="300" y="245" font-family="system-ui, sans-serif" font-size="16" font-weight="700" text-anchor="middle" fill="#0F172A">
      ${isVideo ? "Inspection Video Attachment" : "Site Evidence Photograph"}
    </text>
    <text x="300" y="270" font-family="monospace" font-size="12" text-anchor="middle" fill="#64748B">
      ${filename.length > 40 ? filename.slice(0, 37) + "..." : filename}
    </text>
    <text x="300" y="310" font-family="system-ui, sans-serif" font-size="11" text-anchor="middle" fill="#0284C7">
      CivicTrack Secure Evidence Preview &bull; Private Presigned Object
    </text>
  </svg>`;

  return new NextResponse(svg, {
    headers: {
      "Content-Type": "image/svg+xml",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
