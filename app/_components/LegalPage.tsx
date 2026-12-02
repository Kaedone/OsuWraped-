import Link from "next/link";
import { Suspense } from "react";
import { getDictionary, withLocale } from "@/i18n";
import { getLegalDoc, type LegalBlock, type LegalKind } from "@/i18n/legal";
import { getRequestLocale, getUrlLocale } from "@/i18n/server";
import { legalEnv } from "@/lib/env";
import { LanguageSwitch } from "@/app/_components/LanguageSwitch";
import { Logo } from "@/app/_components/Motif";
import { HtmlLang } from "@/app/_components/HtmlLang";
import { SiteFooter } from "@/app/_components/SiteFooter";

/** Страница /privacy или /terms: язык из cookie, поэтому внутри <Suspense>. */
export function LegalPage({ kind }: { kind: LegalKind }) {
  return (
    <Suspense fallback={<main className="flex-1" />}>
      <LegalContent kind={kind} />
    </Suspense>
  );
}

function siteHost(): string {
  try {
    return new URL(process.env.APP_URL ?? "").host || "Reverse Arrow";
  } catch {
    return "Reverse Arrow";
  }
}

async function LegalContent({ kind }: { kind: LegalKind }) {
  const [locale, urlLocale] = await Promise.all([getRequestLocale(), getUrlLocale()]);
  const dict = getDictionary(locale);
  const env = legalEnv();
  const doc = getLegalDoc(kind, locale, {
    name: env.operatorName ?? dict.legal.notSet,
    email: env.contactEmail ?? dict.legal.notSet,
    site: siteHost(),
    db: env.dbLocation ?? "Neon Inc.",
  });

  return (
    <div lang={locale} className="relative flex flex-1 flex-col">
      <HtmlLang locale={locale} />
      <header className="relative z-10 flex items-center justify-between gap-4 px-4 pt-5 sm:px-8">
        <Link href={withLocale("/", urlLocale)} aria-label={dict.legal.back}>
          <Logo name={dict.brand.name} />
        </Link>
        <LanguageSwitch current={locale} label={dict.home.languageLabel} />
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-4 py-12 sm:px-8">
        <div className="flex flex-col gap-2">
          <h1 className="font-display text-3xl leading-tight break-words hyphens-auto sm:text-5xl">
            {doc.title}
          </h1>
          <p className="text-cream/60 text-sm">{doc.effective}</p>
        </div>
        {doc.sections.map((section) => (
          <section key={section.title} className="flex flex-col gap-3">
            <h2 className="font-display text-xl">{section.title}</h2>
            {section.blocks.map((block, i) => (
              <Block key={i} block={block} />
            ))}
          </section>
        ))}
        <Link
          href={withLocale("/", urlLocale)}
          className="text-rose font-semibold underline-offset-4 hover:underline"
        >
          ← {dict.legal.back}
        </Link>
      </main>

      <SiteFooter dict={dict} urlLocale={urlLocale} />
    </div>
  );
}

function Block({ block }: { block: LegalBlock }) {
  if ("p" in block) return <p className="text-cream/85 leading-relaxed">{block.p}</p>;
  if ("list" in block) {
    return (
      <ul className="text-cream/85 flex list-disc flex-col gap-1 pl-5 leading-relaxed">
        {block.list.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    );
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr>
            {block.table.head.map((h) => (
              <th key={h} className="border-cream/20 text-cream border-b px-2 py-2 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {block.table.rows.map((row) => (
            <tr key={row.join("|")}>
              {row.map((cell, i) => (
                <td key={i} className="border-cream/10 text-cream/85 border-b px-2 py-2 align-top">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
