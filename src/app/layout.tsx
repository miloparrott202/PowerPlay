import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "PowerPlay — Energy Policy Simulator",
  description:
    "A choice-based simulator focused on national infrastructure development from 1950 to 2050.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
