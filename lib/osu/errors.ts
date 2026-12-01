/** Ошибка ответа osu! API. kind помогает выбрать экран ошибки (см. /?auth=…). */
export class OsuApiError extends Error {
  constructor(
    readonly status: number,
    readonly path: string,
    message = `osu! API ${path}: HTTP ${status}`,
  ) {
    super(message);
    this.name = "OsuApiError";
  }

  /** 401: токен игрока истёк или отозван. */
  get isUnauthorized(): boolean {
    return this.status === 401;
  }

  /** 404: игрок или карта не найдены (в том числе restricted). */
  get isNotFound(): boolean {
    return this.status === 404;
  }

  /** osu! недоступен или нас ограничили: 429 и 5xx после всех повторов, сеть. */
  get isUnavailable(): boolean {
    return this.status === 0 || this.status === 429 || this.status >= 500;
  }
}
