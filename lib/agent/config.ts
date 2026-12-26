import { sql } from "drizzle-orm";
import { db } from "@/lib/db";

export type AgentConfig = {
  enabled: boolean;
  /** 0 to 1. Items scoring at or above this are handled by the agent. */
  threshold: number;
  /** At most this many items per rolling 24 hours, across everything. */
  dailyCap: number;
  scopes: { candidates: boolean; submissions: boolean; factsheets: boolean; duplicates: boolean };
};

export const DEFAULT_CONFIG: AgentConfig = {
  enabled: false,
  threshold: 0.9,
  dailyCap: 20,
  scopes: { candidates: true, submissions: true, factsheets: true, duplicates: true },
};

let ready = false;
async function ensure() {
  if (ready) return;
  await db.execute(sql`CREATE TABLE IF NOT EXISTS "cat".agent_settings (
    key text PRIMARY KEY, value jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now())`);
  ready = true;
}

export async function getAgentConfig(): Promise<AgentConfig> {
  try {
    await ensure();
    const r = (await db.execute(sql`SELECT value FROM "cat".agent_settings WHERE key = 'auto_approve'`)) as unknown as {
      rows: { value: Partial<AgentConfig> }[];
    };
    const v = r.rows[0]?.value ?? {};
    return {
      enabled: v.enabled === true,
      threshold: typeof v.threshold === "number" ? Math.min(1, Math.max(0.5, v.threshold)) : DEFAULT_CONFIG.threshold,
      dailyCap: typeof v.dailyCap === "number" ? Math.min(100, Math.max(1, Math.round(v.dailyCap))) : DEFAULT_CONFIG.dailyCap,
      scopes: { ...DEFAULT_CONFIG.scopes, ...(v.scopes ?? {}) },
    };
  } catch {
    return DEFAULT_CONFIG; // never on if the setting can't be read
  }
}

export async function saveAgentConfig(c: AgentConfig): Promise<void> {
  await ensure();
  await db.execute(sql`INSERT INTO "cat".agent_settings (key, value) VALUES ('auto_approve', ${JSON.stringify(c)}::jsonb)
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = now()`);
}
