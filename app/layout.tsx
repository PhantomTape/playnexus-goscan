import "./globals.css";
import type { ReactNode } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Play Nexus GoScan",
  description:
    "Prismatic GoScan console mapping hosts and ports into a rotating glass lattice.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-black text-slate-50 font-prism antialiased">
        {children}
      </body>
    </html>
  );
}


