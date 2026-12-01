import type { Metadata } from "next";
import { LegalPage } from "@/app/_components/LegalPage";

export const metadata: Metadata = { title: "Privacy Policy · Reverse Arrow" };

export default function PrivacyPage() {
  return <LegalPage kind="privacy" />;
}
