import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Shrestha Rentals",
  description: "Property management for the Shrestha rental portfolio",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
