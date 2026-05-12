import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "BracketPool",
  description: "Create, join, and score 64-team tournament bracket pools."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
