import type { Metadata } from "next";
import { getDictionary, DEFAULT_LOCALE } from "@/i18n";
import "./globals.css";

const { meta } = getDictionary(DEFAULT_LOCALE);

export const metadata: Metadata = {
  title: meta.title,
  description: meta.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
