import { apiUser, handle } from "@/server/api";
import { getEmployee } from "@/server/employees";
export const GET = (req: Request) => handle(async () => { const u = await apiUser(req); const e = u.employeeId ? await getEmployee(u, u.employeeId) : null;
  return { id: u.id, email: u.email, locale: u.locale, timezone: u.timezone, permissions: [...u.perms].sort(), roles: u.roles, employee: e && { id: e.id, number: e.employee_number, firstName: e.first_name, lastName: e.last_name, jobTitle: e.job_title, unit: { id: e.org_unit_id, name: e.unit_name }, hireDate: e.hire_date } }; });
