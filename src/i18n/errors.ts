import common from "./messages/common";

const KNOWN = new Set(Object.keys((common.en as { errors: Record<string, string> }).errors));

/** i18n key for an error code coming from a URL or an exception; unknown codes fall back to a generic message. */
export function errKey(code: string | null | undefined): string {
  return code && KNOWN.has(code) ? `common.errors.${code}` : "common.errors.generic";
}
