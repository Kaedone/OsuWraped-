import { describe, expect, it } from "vitest";
import { cardHref } from "./share-button";

describe("адрес карточки", () => {
  it("добавляет формат и язык, сохраняя свои параметры", () => {
    expect(cardHref("/api/card", "ru")).toBe("/api/card?format=story&locale=ru");
    expect(cardHref("/api/card?mock=mockNewbie", "en", "og")).toBe(
      "/api/card?mock=mockNewbie&format=og&locale=en",
    );
  });
});
