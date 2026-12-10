import "server-only";
import { sql, type Tx } from "./db";

export async function audit(
  entry: { actorId: string | null; action: string; entity: string; entityId?: string | null; locationId?: string | null; organizationId?: string | null; metadata?: Record<string, unknown> },
  tx?: Tx,
) {
  const q = tx ?? sql;
  await q`insert into audit_logs (actor_id, action, entity, entity_id, location_id, organization_id, metadata)
    values (${entry.actorId}, ${entry.action}, ${entry.entity}, ${entry.entityId ?? null}, ${entry.locationId ?? null}, ${entry.organizationId ?? null}, ${q.json((entry.metadata ?? {}) as never)})`;
}
