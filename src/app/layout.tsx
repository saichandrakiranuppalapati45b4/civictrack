import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CivicTrack — Municipal Infrastructure & Project Monitoring Platform",
  description:
    "Enterprise-grade municipal administration dashboard for infrastructure projects, vendor tracking, capital budgets, and field progress.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-background text-slate-900 antialiased font-sans">
        {children}
      </body>
    </html>
  );
}
