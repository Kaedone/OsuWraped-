/**
 * Имена классов с префиксом: css.slide → "ra-s-slide". Стили слайдов лежат в обычных
 * CSS-файлах (slides/slides.css, player/player.css) с префиксами ra-s- и ra-p-:
 * CSS-модули здесь не работают, правило "*.css" в next.config.ts их ломает.
 */
export function cls(prefix: string): Record<string, string> {
  return new Proxy({} as Record<string, string>, {
    get: (_, key) => (typeof key === "string" ? `${prefix}${key}` : undefined),
  });
}
