import { db } from "@/lib/db";
import { discordRest } from "@/lib/discord/rest";
import { DIVISION_KEYS, DIVISIONS, type DivisionKey } from "./divisions";

// The Crimson Hand's settings: one row per server, plus one row per division.
// Both are read through helpers that invent the defaults when nothing has been
// saved yet, so no caller ever has to handle a missing config.

/** Every REST call The Crimson Hand makes goes out under its own token. */
export const rest = discordRest("COUNCIL_BOT_TOKEN", "The Crimson Hand");

const SINGLETON = "singleton";

export type CouncilConfig = {
  guildId: string;
  handsRoleId: string;
  scarletRoleId: string;
  memberRoleId: string;
  announceChannelId: string;
  pointsWebhookUrl: string;
  /** Anti-nuke: see lib/discord/guard.ts. */
  securityChannelId: string;
  lockedAt: Date | null;
  lockedById: string;
  lockReason: string;
  /** Double shift points run until this time (see ./shift-points.ts). */
  doublePointsUntil: Date | null;
  doublePointsById: string;
};

export const EMPTY_CONFIG: CouncilConfig = {
  guildId: "",
  handsRoleId: "",
  scarletRoleId: "",
  memberRoleId: "",
  announceChannelId: "",
  pointsWebhookUrl: "",
  securityChannelId: "",
  lockedAt: null,
  lockedById: "",
  lockReason: "",
  doublePointsUntil: null,
  doublePointsById: "",
};

export type DivisionConfig = {
  reviewerRoleId: string;
  staffRoleId: string;
  reviewChannelId: string;
  divisionRoleId: string;
  announceChannelId: string;
};

export type DivisionConfigs = Record<DivisionKey, DivisionConfig>;

export const EMPTY_DIVISION: DivisionConfig = {
  reviewerRoleId: "",
  staffRoleId: "",
  reviewChannelId: "",
  divisionRoleId: "",
  announceChannelId: "",
};

export function emptyDivisionConfigs(): DivisionConfigs {
  return Object.fromEntries(
    DIVISION_KEYS.map((key) => [key, { ...EMPTY_DIVISION }])
  ) as DivisionConfigs;
}

const pickConfig = (row: CouncilConfig): CouncilConfig => ({
  guildId: row.guildId,
  handsRoleId: row.handsRoleId,
  scarletRoleId: row.scarletRoleId,
  memberRoleId: row.memberRoleId,
  announceChannelId: row.announceChannelId,
  pointsWebhookUrl: row.pointsWebhookUrl,
  securityChannelId: row.securityChannelId,
  lockedAt: row.lockedAt,
  lockedById: row.lockedById,
  lockReason: row.lockReason,
  doublePointsUntil: row.doublePointsUntil,
  doublePointsById: row.doublePointsById,
});

const pickDivision = (row: DivisionConfig): DivisionConfig => ({
  reviewerRoleId: row.reviewerRoleId,
  staffRoleId: row.staffRoleId,
  reviewChannelId: row.reviewChannelId,
  divisionRoleId: row.divisionRoleId,
  announceChannelId: row.announceChannelId,
});

// One settings row per server, keyed by the server's id, so each server The
// Crimson Hand is in has its own roles, channels, lockdown and double points.
//
// Before multi-server support there was a single row with id "singleton". It
// still belongs to the server it was set up in (its guildId, or
// COUNCIL_GUILD_ID if setup never saved one), and is moved to that server's id
// the first time settings are saved there. Reads fall back to it until then.

async function legacyRow(guildId: string) {
  const row = await db.councilGuildConfig.findUnique({ where: { id: SINGLETON } });
  if (!row) return null;
  const owner = row.guildId || process.env.COUNCIL_GUILD_ID || "";
  return owner === guildId ? row : null;
}

export async function getCouncilConfig(guildId: string): Promise<CouncilConfig> {
  const row =
    (await db.councilGuildConfig.findUnique({ where: { id: guildId } })) ??
    (await legacyRow(guildId));
  return row ? pickConfig(row) : { ...EMPTY_CONFIG, guildId };
}

/** Only the keys present are written, so setup can adjust one thing at a time. */
export async function saveCouncilConfig(
  guildId: string,
  patch: Partial<CouncilConfig>
): Promise<CouncilConfig> {
  const data = { ...patch, guildId };
  const existing = await db.councilGuildConfig.findUnique({ where: { id: guildId } });
  if (!existing) {
    const legacy = await legacyRow(guildId);
    if (legacy) {
      const moved = await db.councilGuildConfig.update({
        where: { id: SINGLETON },
        data: { ...data, id: guildId },
      });
      return pickConfig(moved);
    }
  }
  const row = await db.councilGuildConfig.upsert({
    where: { id: guildId },
    create: { ...EMPTY_CONFIG, ...data, id: guildId },
    update: data,
  });
  return pickConfig(row);
}

export async function getDivisionConfigs(
  guildId: string
): Promise<DivisionConfigs> {
  const configs = emptyDivisionConfigs();
  const rows = await db.councilDivisionConfig.findMany({ where: { guildId } });
  for (const row of rows) {
    if (row.division in configs) {
      configs[row.division as DivisionKey] = pickDivision(row);
    }
  }
  return configs;
}

export async function saveDivisionConfig(
  guildId: string,
  division: DivisionKey,
  patch: Partial<DivisionConfig>
): Promise<DivisionConfig> {
  const row = await db.councilDivisionConfig.upsert({
    where: { guildId_division: { guildId, division } },
    create: { guildId, division, ...EMPTY_DIVISION, ...patch },
    update: patch,
  });
  return pickDivision(row);
}

/**
 * Where a division's promotion requests are posted: its own review channel,
 * or its parent's when it has none — so a subdivision can share its parent's
 * channel without being configured twice.
 */
export function reviewChannelFor(
  divisions: DivisionConfigs,
  division: DivisionKey
): string {
  return (
    divisions[division].reviewChannelId ||
    divisions[DIVISIONS[division].parent].reviewChannelId
  );
}

/**
 * Where a division's approved promotions are announced: its own announce
 * channel, else its parent's, else the server-wide one (the single channel
 * servers set before each division had its own).
 */
export function announceChannelFor(
  config: CouncilConfig,
  divisions: DivisionConfigs,
  division: DivisionKey
): string {
  return (
    divisions[division].announceChannelId ||
    divisions[DIVISIONS[division].parent].announceChannelId ||
    config.announceChannelId
  );
}
