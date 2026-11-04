import type { NextConfig } from "next";
import dns from "node:dns";

try {
  if (typeof dns.setServers === "function") {
    dns.setServers(["8.8.8.8", "1.1.1.1", "8.8.4.4"]);
  }
} catch {
  // Ignore if restricted
}

const nextConfig: NextConfig = {
  serverExternalPackages: ["mongoose", "bcryptjs"],
};

export default nextConfig;
