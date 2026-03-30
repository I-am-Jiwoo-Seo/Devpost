import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  GoogleAccountConnection,
  UpsertGoogleAccountConnectionInput,
} from "@/lib/contracts/google-accounts";
import {
  toNullableString,
  toString,
  toStringArray,
} from "@/lib/repositories/row-helpers";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function getClient(client?: SupabaseClient) {
  return client ?? createSupabaseServerClient();
}

function mapGoogleAccountConnectionRow(
  row: Record<string, unknown>
): GoogleAccountConnection {
  return {
    id: toString(row.id),
    civicUserId: toString(row.civic_user_id),
    googleSubject: toString(row.google_subject),
    googleEmail: toString(row.google_email),
    grantedScopes: toStringArray(row.granted_scopes),
    encryptedAccessToken: toString(row.encrypted_access_token),
    encryptedRefreshToken: toNullableString(row.encrypted_refresh_token),
    tokenExpiry: toNullableString(row.token_expiry),
    tokenType: toNullableString(row.token_type),
    createdAt: toString(row.created_at),
    updatedAt: toString(row.updated_at),
  };
}

export async function getGoogleAccountConnectionByCivicUserId(
  civicUserId: string,
  client?: SupabaseClient
): Promise<GoogleAccountConnection | null> {
  const supabase = getClient(client);
  const { data, error } = await supabase
    .from("google_account_connections")
    .select("*")
    .eq("civic_user_id", civicUserId)
    .maybeSingle();

  if (error) {
    throw new Error(
      `[google-accounts] Failed to load Google account for Civic user ${civicUserId}: ${error.message}`
    );
  }

  return data
    ? mapGoogleAccountConnectionRow(data as Record<string, unknown>)
    : null;
}

export async function upsertGoogleAccountConnection(
  input: UpsertGoogleAccountConnectionInput,
  client?: SupabaseClient
): Promise<GoogleAccountConnection> {
  const supabase = getClient(client);
  const now = new Date().toISOString();

  const { data, error } = await supabase
    .from("google_account_connections")
    .upsert(
      {
        civic_user_id: input.civicUserId,
        google_subject: input.googleSubject,
        google_email: input.googleEmail,
        granted_scopes: input.grantedScopes,
        encrypted_access_token: input.encryptedAccessToken,
        encrypted_refresh_token: input.encryptedRefreshToken,
        token_expiry: input.tokenExpiry,
        token_type: input.tokenType,
        updated_at: now,
      },
      {
        onConflict: "civic_user_id",
      }
    )
    .select("*")
    .single();

  if (error) {
    throw new Error(
      `[google-accounts] Failed to upsert Google account for Civic user ${input.civicUserId}: ${error.message}`
    );
  }

  return mapGoogleAccountConnectionRow(data as Record<string, unknown>);
}
