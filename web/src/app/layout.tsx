import type { Metadata } from "next";
import { Poppins } from "next/font/google";
import "./globals.css";

const poppins = Poppins({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
  variable: "--font-poppins",
});

export const metadata: Metadata = {
  title: "Hope, Inc. ERP",
  description: "This is Hope, Inc. ERP, where we bring customers, products, employees, and sales together in one integrated and dependable business system.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={poppins.variable} suppressHydrationWarning>
      {/* Browser extensions (Grammarly, etc.) add attributes to <body> before React loads; this only silences that one warning */}
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}