import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "osu! Wrapped 2026",
  description: "Твой год в osu! в виде сторис.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
