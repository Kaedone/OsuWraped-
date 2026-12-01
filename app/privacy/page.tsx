import type { Metadata } from "next";
import { localizedMetadata } from "@/app/_lib/metadata";
import { LegalPage } from "@/app/_components/LegalPage";

export function generateMetadata(): Promise<Metadata> {
  return localizedMetadata((dict) => dict.footer.privacy);
}

export default function PrivacyPage() {
  return <LegalPage kind="privacy" />;
}
