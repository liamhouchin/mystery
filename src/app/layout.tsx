import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Whodunit — Murder Mystery Party",
  description:
    "AI-generated murder mystery parties for real groups in real rooms.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
