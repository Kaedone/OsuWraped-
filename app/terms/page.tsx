import type { Metadata } from "next";
import { LegalPage } from "@/app/_components/LegalPage";

export const metadata: Metadata = { title: "Terms of Use · Reverse Arrow" };

export default function TermsPage() {
  return <LegalPage kind="terms" />;
}
