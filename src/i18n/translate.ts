export type Dict = { [k: string]: string | Dict };

export function lookup(dict: Dict | undefined, key: string): string | undefined {
  let cur: string | Dict | undefined = dict;
  for (const part of key.split(".")) {
    if (!cur || typeof cur === "string") return undefined;
    cur = cur[part];
  }
  return typeof cur === "string" ? cur : undefined;
}

export type TFn = (key: string, vars?: Record<string, string | number>) => string;

export function makeT(primary: Dict, fallback: Dict): TFn {
  return (key, vars) => {
    let s = lookup(primary, key) ?? lookup(fallback, key) ?? key;
    if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
    return s;
  };
}

/** { a: { b: "x" } } → { "a.b": "x" }. Used to hand one namespace to a client component. */
export function flatten(dict: Dict | string, prefix = ""): Record<string, string> {
  if (typeof dict === "string") return { [prefix]: dict };
  return Object.assign({}, ...Object.entries(dict).map(([k, v]) => flatten(v, prefix ? `${prefix}.${k}` : k)));
}
