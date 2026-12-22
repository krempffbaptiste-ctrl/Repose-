/** Quiz typed as text: a question line, then its options; the right one starts with "*", the others with "-". Blank line between questions. */
export function parseQuiz(text: string): { questions: { q: string; options: string[] }[]; key: number[] } | null {
  const questions: { q: string; options: string[] }[] = [], key: number[] = [];
  for (const block of text.replace(/\r/g, "").split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean)) {
    const [q, ...lines] = block.split("\n").map((l) => l.trim()).filter(Boolean);
    const options = lines.map((l) => /^([*-])\s*(.+)$/.exec(l)); if (!q || /^[*-]/.test(q) || options.length < 2 || options.length > 8 || options.some((o) => !o)) return null;
    const right = options.flatMap((o, i) => (o![1] === "*" ? [i] : [])); if (right.length !== 1) return null;
    questions.push({ q, options: options.map((o) => o![2]!) }); key.push(right[0]!);
  }
  return questions.length <= 50 ? { questions, key } : null;
}
