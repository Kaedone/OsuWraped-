import type { Metadata } from "next";
import { getDictionary, DEFAULT_LOCALE } from "@/i18n";
import { shareMetadata } from "./_lib/metadata";
import { dela, onest } from "./fonts";
import "./globals.css";

const { meta } = getDictionary(DEFAULT_LOCALE);

// Базовый адрес для абсолютных ссылок в og:image и twitter:image (превью ссылок).
const appUrl = process.env.APP_URL?.trim();

export const metadata: Metadata = {
  ...(appUrl ? { metadataBase: new URL(appUrl) } : {}),
  // Картинку берут app/opengraph-image.tsx и app/twitter-image.tsx.
  ...shareMetadata(meta.title, meta.description),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${dela.variable} ${onest.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
