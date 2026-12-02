"use client";

import { CrashScreen } from "@/app/_components/CrashScreen";

/** Сбой внутри страницы (корневой layout жив): «Combo broken». */
export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  return <CrashScreen error={error} retry={retry} />;
}
