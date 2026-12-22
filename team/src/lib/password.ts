const WEAK = ["123456789012", "password1234", "motdepasse12", "azertyuiop12", "qwertyuiop12"];
/** Password policy (NIST 800-63B style): length ≥ 12, not in a small deny-list, some variety. */
export const passwordOk = (p: string) => p.length >= 12 && p.length <= 200 && !WEAK.includes(p.toLowerCase()) && new Set(p).size >= 5;
