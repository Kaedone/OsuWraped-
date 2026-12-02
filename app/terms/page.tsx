import type { Metadata } from "next";
import { localizedMetadata } from "@/app/_lib/metadata";
import { seoMetadata } from "@/app/_lib/seo";
import { LegalPage } from "@/app/_components/LegalPage";

export async function generateMetadata({ searchParams }: PageProps<"/terms">): Promise<Metadata> {
  const [base, seo] = await Promise.all([
    localizedMetadata((dict) => dict.footer.terms),
    seoMetadata("/terms", searchParams),
  ]);
  return { ...base, ...seo };
}

export default function TermsPage() {
  return <LegalPage kind="terms" />;
}
