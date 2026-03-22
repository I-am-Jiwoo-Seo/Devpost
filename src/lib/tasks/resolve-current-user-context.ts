import type { WorkspaceMember } from "@/lib/contracts/workspaces";
import { getCurrentUserEnv } from "@/lib/env";

export type TaskOwnerType = "current_user" | "other_person" | "shared" | "unknown";

export interface CurrentUserContext {
  displayName: string;
  aliases: string[];
  workspaceMemberId: string | null;
  workspaceMemberName: string | null;
  discordUserId: string | null;
  discordDisplayName: string | null;
  resolution: "linked_identity" | "heuristic";
}

function normalizeIdentity(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function unique(values: string[]): string[] {
  return Array.from(new Set(values.map((value) => value.trim()).filter(Boolean)));
}

export function resolveCurrentUserContext(
  members: WorkspaceMember[],
  overrides?: {
    name?: string | null;
    aliases?: string[] | null;
    discordUserId?: string | null;
    discordDisplayName?: string | null;
  }
): CurrentUserContext | null {
  const envUser = getCurrentUserEnv();
  const displayName =
    overrides?.name?.trim() ||
    overrides?.discordDisplayName?.trim() ||
    envUser.ALTERMIND_CURRENT_USER_NAME?.trim() ||
    "";
  const aliases = unique([
    ...(overrides?.aliases ?? []),
    ...envUser.ALTERMIND_CURRENT_USER_ALIASES,
    overrides?.discordDisplayName ?? "",
    displayName,
  ]);

  if (!displayName && !overrides?.discordUserId) {
    return null;
  }

  const matchedMemberByDiscordId =
    overrides?.discordUserId
      ? members.find(
          (member) => member.externalDiscordUserId === overrides.discordUserId
        ) ?? null
      : null;
  const normalizedAliases = new Set(aliases.map(normalizeIdentity));
  const matchedMember =
    matchedMemberByDiscordId ??
    members.find((member) => normalizedAliases.has(normalizeIdentity(member.name))) ??
    null;

  if (matchedMember) {
    aliases.push(matchedMember.name);
  }

  return {
    displayName: matchedMember?.name ?? displayName,
    aliases: unique(aliases),
    workspaceMemberId: matchedMember?.id ?? null,
    workspaceMemberName: matchedMember?.name ?? null,
    discordUserId: overrides?.discordUserId ?? matchedMember?.externalDiscordUserId ?? null,
    discordDisplayName: overrides?.discordDisplayName ?? matchedMember?.name ?? null,
    resolution: matchedMemberByDiscordId ? "linked_identity" : "heuristic",
  };
}

export function isTaskRelevantToCurrentUser(
  input: {
    relevantToUser: boolean | null | undefined;
    ownerType: TaskOwnerType | null | undefined;
    assigneeMemberId: string | null | undefined;
  },
  currentUser: CurrentUserContext | null
): boolean {
  if (!currentUser) {
    return true;
  }

  if (input.relevantToUser === true) {
    return true;
  }

  if (input.assigneeMemberId && currentUser.workspaceMemberId) {
    return input.assigneeMemberId === currentUser.workspaceMemberId;
  }

  if (input.ownerType === "current_user") {
    return true;
  }

  return false;
}
