import { getI18n } from "@/i18n/server";

export async function FaqList({ limit = 8 }: { limit?: number }) {
  const { t } = await getI18n();
  const ids = [1, 2, 3, 4, 5, 6, 7, 8].slice(0, limit);
  return (
    <div className="divide-y divide-border rounded-[1.25rem] border border-border bg-surface">
      {ids.map((i) => (
        <details key={i} className="group p-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
            {t(`support.faq.q${i}`)}
            <span aria-hidden className="text-xl leading-none text-muted transition group-open:rotate-45">+</span>
          </summary>
          <p className="mt-3 text-sm text-muted">{t(`support.faq.a${i}`)}</p>
        </details>
      ))}
    </div>
  );
}
