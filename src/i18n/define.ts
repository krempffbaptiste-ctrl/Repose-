import type { Dict } from "./translate";

export type Shape<T> = { [K in keyof T]: T[K] extends string ? string : Shape<T[K]> };
type DeepPartial<T> = { [K in keyof T]?: T[K] extends string ? string : DeepPartial<T[K]> };

/**
 * A message namespace. `fr` must have exactly the same keys as `en` (enforced by TypeScript):
 * French and English are complete. Other locales are partial and fall back to English per key.
 */
export function defineMessages<T extends Dict>(m: { en: T; fr: Shape<T>; es?: DeepPartial<Shape<T>>; de?: DeepPartial<Shape<T>>; it?: DeepPartial<Shape<T>>; ar?: DeepPartial<Shape<T>>; zh?: DeepPartial<Shape<T>>; ja?: DeepPartial<Shape<T>> }) {
  return m;
}
