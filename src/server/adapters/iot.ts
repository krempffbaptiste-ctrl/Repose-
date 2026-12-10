import "server-only";
import { sql } from "../db";

export type CabinState = {
  light: number;          // 0-100 %
  colorTemp: "warm" | "neutral" | "cool";
  temperatureC: number;
  ventilation: 0 | 1 | 2 | 3;
  sound: string;          // silence | rain | ocean | forest
  volume: number;         // 0-100
  alarmAt: string | null; // ISO
  doNotDisturb: boolean;
};
export const defaultCabinState: CabinState = { light: 30, colorTemp: "warm", temperatureC: 21, ventilation: 1, sound: "silence", volume: 30, alarmAt: null, doNotDisturb: true };

export type DeviceCommandResult = { ok: boolean; simulated: boolean; state?: Record<string, unknown>; error?: string };

export interface IoTAdapter {
  readonly simulated: boolean;
  unlock(deviceId: string, context: { grantId: string; durationSec: number }): Promise<DeviceCommandResult>;
  setState(deviceId: string, patch: Record<string, unknown>): Promise<DeviceCommandResult>;
}

/**
 * Simulation adapter: records the requested state in `access_devices.state`.
 * NO physical lock or cabin is actuated. UI must display the simulation badge.
 */
class SimulationAdapter implements IoTAdapter {
  readonly simulated = true;
  async unlock(deviceId: string, ctx: { grantId: string; durationSec: number }) {
    const [d] = await sql<{ state: Record<string, unknown> }[]>`
      update access_devices set state = state || ${sql.json({ lastUnlockAt: new Date().toISOString(), lastGrantId: ctx.grantId, unlockSec: ctx.durationSec })},
        last_seen_at = now() where id = ${deviceId} and status <> 'disabled' returning state`;
    return d ? { ok: true, simulated: true, state: d.state } : { ok: false, simulated: true, error: "device_unavailable" };
  }
  async setState(deviceId: string, patch: Record<string, unknown>) {
    const [d] = await sql<{ state: Record<string, unknown> }[]>`
      update access_devices set state = state || ${sql.json(patch as never)}, last_seen_at = now()
      where id = ${deviceId} and status in ('online') returning state`;
    return d ? { ok: true, simulated: true, state: d.state } : { ok: false, simulated: true, error: "device_offline" };
  }
}

export function iotAdapter(adapterName: string): IoTAdapter {
  // Real vendor adapters (e.g. certified smart locks) must be added here after a hardware
  // risk analysis (docs/RISKS.md). Until then every device runs in simulation.
  void adapterName;
  return new SimulationAdapter();
}
