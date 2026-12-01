import type { Metadata } from "next";
import { getDictionary, DEFAULT_LOCALE } from "@/i18n";
import { dela, onest } from "./fonts";
import "./globals.css";

const { meta } = getDictionary(DEFAULT_LOCALE);

// Базовый адрес для абсолютных ссылок в og:image и twitter:image (превью ссылок).
const appUrl = process.env.APP_URL?.trim();

export const metadata: Metadata = {
  ...(appUrl ? { metadataBase: new URL(appUrl) } : {}),
  title: meta.title,
  description: meta.description,
  // Картинку берут app/opengraph-image.tsx и app/twitter-image.tsx.
  openGraph: {
    type: "website",
    siteName: "Reverse Arrow",
    title: meta.title,
    description: meta.description,
  },
  twitter: {
    card: "summary_large_image",
    title: meta.title,
    description: meta.description,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${dela.variable} ${onest.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
