import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MY CONTROL",
  description: "Personal and business management operating system",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ro" className="h-full">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
