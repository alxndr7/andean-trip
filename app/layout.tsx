import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Hotel & Tour Trip Planner",
  description: "Interactive hotel-first itinerary planning experience."
};

export default function RootLayout({
  children
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
