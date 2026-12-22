import "server-only";
import { elevated, withUser } from "./db";
import type { CurrentUser } from "./auth";
import { uploadDocument } from "./documents";
import { DomainError } from "./errors";
import { approversOf, notify, userOf } from "./notify";
import { today } from "@/lib/time";

export const EXPENSE_CATEGORIES = ["travel", "meal", "lodging", "equipment", "other"] as const;
export type Expense = { id: string; employee_id: string; name: string; unit_name: string; category: string; spent_on: string; amount_cents: number; currency: string; description: string; document_id: string; status: string; comment: string | null };
export const myExpenses = (u: CurrentUser) => withUser(u.id, (tx) => tx<Expense[]>`select x.*, '' "name", o.name unit_name from expenses x join org_units o on o.id = x.org_unit_id where x.employee_id = app.eid() order by x.spent_on desc, x.created_at desc limit 100`);

export async function submitExpense(u: CurrentUser, i: { category: string; spentOn: string; amountCents: number; description: string; file: { name: string; bytes: Buffer } }) {
  if (!u.employeeId) throw new DomainError("not_active");
  if (i.spentOn > today(u.timezone)) throw new DomainError("in_future");
  await uploadDocument(u, { employeeId: u.employeeId, unitId: null, category: "expense_receipt", title: i.description.slice(0, 160), requiresAck: false, expiresOn: null, file: i.file }, async (tx, doc) => {
    await tx`insert into expenses (employee_id, org_unit_id, category, spent_on, amount_cents, currency, description, document_id)
      select ${u.employeeId}, id, ${i.category}, ${i.spentOn}, ${i.amountCents}, currency, ${i.description}, ${doc} from org_units where id = ${u.unitId}`;
    await elevated(tx, async (s) => { for (const a of await approversOf(s, u.employeeId!, "expenses.approve")) await notify(s, a, "expense_submitted", { name: `${u.firstName} ${u.lastName}` }, "/manage/expenses"); });
  });
}
export async function cancelExpense(u: CurrentUser, id: string) {
  await withUser(u.id, async (tx) => { if ((await tx`update expenses set status = 'cancelled' where id = ${id} and employee_id = app.eid() and status = 'pending'`).count !== 1) throw new DomainError("not_cancellable"); });
}
/** To decide (approvers) and to reimburse (payroll, accounting), others' only. Names are added after RLS has chosen the rows. */
export const expenseBoard = (u: CurrentUser) => withUser(u.id, async (tx) => {
  const rows = await tx<Expense[]>`select x.*, o.name unit_name from expenses x join org_units o on o.id = x.org_unit_id where x.employee_id is distinct from app.eid()
    and ((x.status = 'pending' and x.org_unit_id = any((select app.perm_units('expenses.approve'))::uuid[])) or (x.status = 'approved' and x.org_unit_id = any((select app.perm_units('expenses.pay'))::uuid[])) or x.status in ('reimbursed','rejected') and x.created_at > now() - interval '90 days') order by x.spent_on limit 500`;
  const names = new Map((await elevated(tx, (s) => s<{ id: string; name: string }[]>`select id, first_name || ' ' || last_name "name" from employees where id = any(${rows.map((r) => r.employee_id)})`)).map((r) => [r.id, r.name]));
  return rows.map((r) => ({ ...r, name: names.get(r.employee_id) ?? "" }));
});
async function move(u: CurrentUser, id: string, to: "approved" | "rejected" | "reimbursed", comment: string | null) {
  await withUser(u.id, async (tx) => {
    const paid = to === "reimbursed";
    const [x] = paid
      ? await tx<Expense[]>`update expenses set status = 'reimbursed', reimbursed_by = ${u.id}, reimbursed_at = now() where id = ${id} and status = 'approved' returning *`
      : await tx<Expense[]>`update expenses set status = ${to}, comment = ${comment}, decided_by = ${u.id}, decided_at = now() where id = ${id} and status = 'pending' returning *`;
    if (!x) throw new DomainError("forbidden");
    await tx`select app.audit(${`expense.${to}`}, 'expense', ${id}, (select org_unit_id from expenses where id = ${id}), ${tx.json({ amount: x.amount_cents, currency: x.currency })})`;
    await elevated(tx, async (s) => notify(s, await userOf(s, x.employee_id), `expense_${to}`, { label: x.description }, "/expenses"));
  });
}
export async function decideExpense(u: CurrentUser, id: string, approve: boolean, comment: string | null) {
  if (!approve && !comment) throw new DomainError("reason_required");
  await move(u, id, approve ? "approved" : "rejected", comment);
}
/** Records that accounting paid outside RIPOSE TEAM. The platform never moves money. */
export const markReimbursed = (u: CurrentUser, id: string) => move(u, id, "reimbursed", null);
