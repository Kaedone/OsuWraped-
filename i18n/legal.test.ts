import { describe, expect, it } from "vitest";
import { getLegalDoc, type LegalKind } from "./legal";
import { LOCALES } from "./locales";

const vars = { name: "Тест Тестович", email: "a@b.c", site: "example.app", db: "Neon Inc." };

describe("юридические документы", () => {
  for (const kind of ["privacy", "terms"] as LegalKind[]) {
    it(`${kind}: подставлены все значения, нет слова Wrapped, ru и en одной формы`, () => {
      const docs = LOCALES.map((l) => getLegalDoc(kind, l, vars));
      for (const doc of docs) {
        const text = JSON.stringify(doc);
        expect(text).not.toMatch(/\{\w+\}/);
        expect(text).not.toMatch(/wrapped/i);
        expect(text).toContain("a@b.c");
        expect(text).toContain("Тест Тестович");
      }
      expect(docs[0].sections.length).toBe(docs[1].sections.length);
    });
  }

  it("в Политике срок хранения совпадает с cron", () => {
    expect(JSON.stringify(getLegalDoc("privacy", "ru", vars))).toContain("365 дней");
  });
});
