"use client";
import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";

export function Submit({ children, className = "btn", confirm }: { children: ReactNode; className?: string; confirm?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending} onClick={(e) => { if (confirm && !window.confirm(confirm)) e.preventDefault(); }}>{pending ? "Envoi en cours" : children}</button>;
}
type FieldProps = { name: string; label: string; hint?: string; error?: string; value?: string; type?: string; required?: boolean; rows?: number; options?: readonly (readonly [string, string])[]; autoComplete?: string; maxLength?: number };
export function Field({ name, label, hint, error, value, type = "text", required, rows, options, autoComplete, maxLength }: FieldProps) {
  const describedBy = [hint && `${name}-hint`, error && `${name}-error`].filter(Boolean).join(" ") || undefined;
  const common = { id: name, name, defaultValue: value, required, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy, autoComplete, maxLength };
  return (
    <div className="field">
      <label htmlFor={name}>{label}{!required && <span className="optional"> (facultatif)</span>}</label>
      {hint && <p className="hint" id={`${name}-hint`}>{hint}</p>}
      {options ? <select {...common} key={value} defaultValue={value ?? ""}><option value="" disabled>Choisir</option>{options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        : rows ? <textarea {...common} rows={rows} /> : <input {...common} type={type} />}
      {error && <p className="error" id={`${name}-error`}>{error}</p>}
    </div>
  );
}
/** Champ piège pour les robots, invisible et hors tabulation. */
export const Honeypot = () => <div className="trap" aria-hidden="true"><label>Ne pas remplir<input name="website" tabIndex={-1} autoComplete="off" /></label></div>;
