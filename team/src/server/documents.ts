import "server-only";
import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { elevated, withUser, type Tx } from "./db";
import type { CurrentUser } from "./auth";
import { DomainError } from "./errors";
import { env } from "./env";
import { notify, userOf } from "./notify";

export const MAX_FILE = 4 * 1024 * 1024;
export const PERSONAL_CATEGORIES = ["leave_justification", "identity", "other"] as const;
export const HR_CATEGORIES = ["contract", "certificate", "training", "identity", "other"] as const;
export const LIBRARY_CATEGORIES = ["policy", "procedure"] as const;

/** Trust the bytes, not the extension or the declared type. */
export function sniff(b: Buffer): string | null {
  if (b.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  if (b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  return null;
}
const key = () => createHash("sha256").update("documents:" + env.ENCRYPTION_KEY).digest();
/** AES-256-GCM; the document id is authenticated so that two blobs cannot be swapped in the database. */
export function seal(plain: Buffer, id: string): Buffer {
  const iv = randomBytes(12), c = createCipheriv("aes-256-gcm", key(), iv);
  c.setAAD(Buffer.from(id));
  const enc = Buffer.concat([c.update(plain), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), enc]);
}
export function open(blob: Buffer, id: string): Buffer {
  const d = createDecipheriv("aes-256-gcm", key(), blob.subarray(0, 12));
  d.setAAD(Buffer.from(id)); d.setAuthTag(blob.subarray(12, 28));
  return Buffer.concat([d.update(blob.subarray(28)), d.final()]);
}

export type Doc = { id: string; employee_id: string | null; unit_name: string; category: string; title: string; filename: string; size: number; created_at: Date; expires_on: string | null; requires_ack: boolean; acked: boolean; archived_at: Date | null };
const cols = (tx: Tx) => tx`select d.id, d.employee_id, o.name unit_name, d.category, d.title, d.filename, d.size, d.created_at, d.expires_on, d.requires_ack, d.archived_at,
  exists(select 1 from document_acks a where a.document_id = d.id and a.user_id = app.uid()) acked from documents d join org_units o on o.id = d.org_unit_id`;
export const myDocuments = (u: CurrentUser) => withUser(u.id, async (tx) => ({
  personal: await tx<Doc[]>`${cols(tx)} where d.employee_id = app.eid() and d.archived_at is null order by d.created_at desc limit 200`,
  library: await tx<Doc[]>`${cols(tx)} where d.employee_id is null and d.archived_at is null order by d.created_at desc limit 200`,
}));
export const employeeDocuments = (u: CurrentUser, id: string) => withUser(u.id, (tx) => tx<Doc[]>`${cols(tx)} where d.employee_id = ${id} and d.archived_at is null order by d.created_at desc limit 200`);

type Upload = { employeeId: string | null; unitId: string | null; category: string; title: string; requiresAck: boolean; expiresOn: string | null; file: { name: string; bytes: Buffer } };
/** `within` runs in the same transaction as the file: an expense never exists without its receipt, nor the reverse. */
export async function uploadDocument(u: CurrentUser, i: Upload, within?: (tx: Tx, documentId: string) => Promise<void>) {
  if (i.file.bytes.length === 0) throw new DomainError("file_required");
  if (i.file.bytes.length > MAX_FILE) throw new DomainError("file_too_large");
  const mime = sniff(i.file.bytes);
  if (!mime) throw new DomainError("file_type");
  const filename = i.file.name.replace(/[^\p{L}\p{N}._ -]/gu, "_").slice(-120) || "document";
  return withUser(u.id, async (tx) => { const doc = await storeDocument(tx, u, { ...i, filename, mime }); await within?.(tx, doc); return doc; });
}
async function storeDocument(tx: Tx, u: CurrentUser, i: Upload & { filename: string; mime: string }) {
    const { filename, mime } = i;
    const unit = i.employeeId ? (await tx<{ o: string }[]>`select org_unit_id o from employees where id = ${i.employeeId}`)[0]?.o : i.unitId;
    if (!unit) throw new DomainError("not_found");
    const [d] = await tx<{ id: string }[]>`insert into documents (employee_id, org_unit_id, category, title, filename, mime, size, sha256, requires_ack, expires_on, uploaded_by)
      values (${i.employeeId}, ${unit}, ${i.category}, ${i.title}, ${filename}, ${mime}, ${i.file.bytes.length}, ${createHash("sha256").update(i.file.bytes).digest("hex")}, ${i.requiresAck}, ${i.expiresOn}, ${u.id}) returning id`;
    await tx`insert into document_blobs (document_id, content) values (${d!.id}, ${seal(i.file.bytes, d!.id)})`;
    await tx`select app.audit('document.upload', 'document', ${d!.id}, ${unit}, ${tx.json({ category: i.category })})`;
    if (i.employeeId && i.employeeId !== u.employeeId) await elevated(tx, async (s) => notify(s, await userOf(s, i.employeeId!), "document_added", { title: i.title }, "/documents"));
    return d!.id;
}
/** RLS decides access; every download of somebody else's document is audited. */
export async function readDocument(u: CurrentUser, id: string) {
  return withUser(u.id, async (tx) => {
    const [d] = await tx<{ filename: string; mime: string; employee_id: string | null; org_unit_id: string; category: string; content: Buffer }[]>`select d.filename, d.mime, d.employee_id, d.org_unit_id, d.category, b.content from documents d join document_blobs b on b.document_id = d.id where d.id = ${id}`;
    if (!d) return null;
    if (d.employee_id && d.employee_id !== u.employeeId) await tx`select app.audit('document.read', 'document', ${id}, ${d.org_unit_id}, ${tx.json({ category: d.category, employee: d.employee_id })})`;
    return { filename: d.filename, mime: d.mime, bytes: open(d.content, id) };
  });
}
export const ackDocument = (u: CurrentUser, id: string) => withUser(u.id, async (tx) => { await tx`insert into document_acks (document_id, user_id) values (${id}, ${u.id}) on conflict do nothing`; });
export async function archiveDocument(u: CurrentUser, id: string) {
  await withUser(u.id, async (tx) => {
    const [d] = await tx<{ org_unit_id: string }[]>`update documents set archived_at = now() where id = ${id} and archived_at is null returning org_unit_id`;
    if (!d) throw new DomainError("forbidden");
    await tx`select app.audit('document.archive', 'document', ${id}, ${d.org_unit_id})`;
  });
}
