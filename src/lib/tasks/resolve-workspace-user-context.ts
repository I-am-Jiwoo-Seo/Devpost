import type { SupabaseClient } from "@supabase/supabase-js";

import type { CivicWorkflowUser } from "@/lib/auth/get-current-user";
import type { Workspace, WorkspaceMember } from "@/lib/contracts/workspaces";
import {
  getCivicDiscordIdentityLinkByWorkspace,
} from "@/lib/repositories/identity-links";
import {
  CurrentUserContext,
  resolveCurrentUserContext,
} from "@/lib/tasks/resolve-current-user-context";

export interface ResolvedWorkspaceUserContext {
  currentUser: CurrentUserContext | null;
  usedLinkedIdentity: boolean;
}

export async function resolveWorkspaceUserContext(
  workspace: Workspace,
  members: WorkspaceMember[],
  options?: {
    civicUser?: CivicWorkflowUser | null;
    fallbackName?: string | null;
    fallbackAliases?: string[] | null;
    client?: SupabaseClient;
  }
): Promise<ResolvedWorkspaceUserContext> {
  let linkedIdentity = null;

  if (options?.civicUser) {
    linkedIdentity = await getCivicDiscordIdentityLinkByWorkspace(
      options.civicUser.id,
      workspace.id,
      options.client
    );

    if (linkedIdentity) {
      console.info(
        `[identity-link] linked identity loaded workspace=${workspace.id} civic=${options.civicUser.id} discord=${linkedIdentity.externalDiscordUserId}`
      );
    } else {
      console.info(
        `[identity-link] fallback heuristic used workspace=${workspace.id} civic=${options.civicUser.id}`
      );
    }
  }

  const currentUser = resolveCurrentUserContext(members, {
    name:
      options?.fallbackName ??
      options?.civicUser?.displayName ??
      linkedIdentity?.discordDisplayName ??
      linkedIdentity?.discordUsername ??
      null,
    aliases: [
      ...(options?.fallbackAliases ?? []),
      ...(options?.civicUser?.aliases ?? []),
      linkedIdentity?.discordUsername ?? "",
      linkedIdentity?.discordDisplayName ?? "",
    ],
    discordUserId: linkedIdentity?.externalDiscordUserId ?? null,
    discordDisplayName:
      linkedIdentity?.discordDisplayName || linkedIdentity?.discordUsername || null,
  });

  return {
    currentUser,
    usedLinkedIdentity: Boolean(linkedIdentity),
  };
}
