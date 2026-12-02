import type { Metadata } from "next";
import { getDictionary, DEFAULT_LOCALE } from "@/i18n";
import { shareMetadata } from "./_lib/metadata";
import { siteUrl } from "./_lib/seo";
import { dela, onest } from "./fonts";
import "./globals.css";

const { meta } = getDictionary(DEFAULT_LOCALE);

export const metadata: Metadata = {
  // Базовый адрес для абсолютных ссылок в og:image и twitter:image (превью ссылок).
  metadataBase: new URL(siteUrl()),
  title: meta.title,
  description: meta.description,
  // Превью ссылки по умолчанию (английское); страницы с localizedMetadata выбирают по ?lang.
  ...shareMetadata(meta.title, meta.description, DEFAULT_LOCALE),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${dela.variable} ${onest.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
