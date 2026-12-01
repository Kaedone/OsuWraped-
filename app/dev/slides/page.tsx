import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SlidesPreview } from "./preview";

export const metadata: Metadata = {
  title: "Слайды на моках",
  robots: { index: false, follow: false },
};

/**
 * Просмотр плеера на моках без входа: для разработки и ревью дизайна (T6).
 * Есть локально и на превью-деплоях Vercel, в продакшене страницы нет.
 */
export default function Page() {
  if (process.env.VERCEL_ENV === "production") notFound();
  return <SlidesPreview />;
}
