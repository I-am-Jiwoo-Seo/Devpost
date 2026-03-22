import { getSlackDemoEnv } from "@/lib/env";
import {
  mapSlackAuthContext,
  mapSlackConversation,
  mapSlackUser,
} from "@/lib/slack/mappers";
import type {
  SlackApiAuthTestResponse,
  SlackApiConversation,
  SlackApiMessage,
  SlackApiUser,
  SlackAuthContext,
  SlackConversationRecord,
  SlackUserRecord,
} from "@/lib/slack/types";

const SLACK_API_BASE_URL = "https://slack.com/api";
const MAX_RETRY_ATTEMPTS = 4;

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class SlackApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly body?: string
  ) {
    super(message);
  }
}

async function requestSlackJson<T>(
  path: string,
  searchParams?: URLSearchParams,
  attempt = 0
): Promise<T> {
  const { SLACK_BOT_TOKEN } = getSlackDemoEnv();
  const url = new URL(`${SLACK_API_BASE_URL}/${path}`);

  if (searchParams) {
    url.search = searchParams.toString();
  }

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${SLACK_BOT_TOKEN}`,
    },
    cache: "no-store",
  });

  if (response.status === 429 && attempt < MAX_RETRY_ATTEMPTS - 1) {
    const retryAfterSeconds = Number.parseFloat(response.headers.get("retry-after") ?? "1");
    const retryDelayMs = Math.max(1000, Math.ceil(retryAfterSeconds * 1000));
    console.warn(
      `[slack] Rate limited on ${path}. Retrying in ${retryDelayMs}ms (attempt ${attempt + 1}/${MAX_RETRY_ATTEMPTS}).`
    );
    await delay(retryDelayMs);
    return requestSlackJson<T>(path, searchParams, attempt + 1);
  }

  const rawBody = await response.text();

  if (!response.ok) {
    throw new SlackApiError(
      `[slack] Slack API request failed (${response.status}): ${rawBody || response.statusText}`,
      response.status,
      rawBody
    );
  }

  let payload: Record<string, unknown>;

  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    throw new SlackApiError(
      `[slack] Slack API returned non-JSON content (${response.status}): ${rawBody.slice(0, 240)}`,
      response.status,
      rawBody
    );
  }

  if (payload.ok !== true) {
    const errorCode =
      typeof payload.error === "string" ? payload.error : "unknown_slack_error";

    throw new SlackApiError(
      `[slack] Slack API ${path} failed: ${errorCode}`,
      response.status,
      rawBody
    );
  }

  return payload as unknown as T;
}

async function postSlackJson<T>(
  path: string,
  body: Record<string, unknown>,
  attempt = 0
): Promise<T> {
  const { SLACK_BOT_TOKEN } = getSlackDemoEnv();
  const url = new URL(`${SLACK_API_BASE_URL}/${path}`);

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${SLACK_BOT_TOKEN}`,
      "Content-Type": "application/json; charset=utf-8",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  if (response.status === 429 && attempt < MAX_RETRY_ATTEMPTS - 1) {
    const retryAfterSeconds = Number.parseFloat(response.headers.get("retry-after") ?? "1");
    const retryDelayMs = Math.max(1000, Math.ceil(retryAfterSeconds * 1000));
    console.warn(
      `[slack] Rate limited on ${path}. Retrying in ${retryDelayMs}ms (attempt ${attempt + 1}/${MAX_RETRY_ATTEMPTS}).`
    );
    await delay(retryDelayMs);
    return postSlackJson<T>(path, body, attempt + 1);
  }

  const rawBody = await response.text();

  if (!response.ok) {
    throw new SlackApiError(
      `[slack] Slack API request failed (${response.status}): ${rawBody || response.statusText}`,
      response.status,
      rawBody
    );
  }

  let payload: Record<string, unknown>;

  try {
    payload = JSON.parse(rawBody) as Record<string, unknown>;
  } catch {
    throw new SlackApiError(
      `[slack] Slack API returned non-JSON content (${response.status}): ${rawBody.slice(0, 240)}`,
      response.status,
      rawBody
    );
  }

  if (payload.ok !== true) {
    const errorCode =
      typeof payload.error === "string" ? payload.error : "unknown_slack_error";

    throw new SlackApiError(
      `[slack] Slack API ${path} failed: ${errorCode}`,
      response.status,
      rawBody
    );
  }

  return payload as unknown as T;
}

export async function fetchSlackAuthContext(): Promise<SlackAuthContext> {
  const payload = await requestSlackJson<SlackApiAuthTestResponse>("auth.test");

  return mapSlackAuthContext({
    teamId: payload.team_id ?? null,
    teamName: payload.team ?? "Slack workspace",
    userId: payload.user_id ?? null,
  });
}

export async function fetchSlackConversation(
  channelId: string
): Promise<SlackConversationRecord> {
  const payload = await requestSlackJson<{ ok: true; channel: SlackApiConversation }>(
    "conversations.info",
    new URLSearchParams({ channel: channelId })
  );
  const auth = await fetchSlackAuthContext();

  return mapSlackConversation(payload.channel, auth.teamId);
}

export async function fetchSlackConversationHistoryPage(
  channelId: string,
  options?: {
    cursor?: string | null;
    limit?: number;
  }
): Promise<{ messages: SlackApiMessage[]; nextCursor: string | null }> {
  const params = new URLSearchParams({
    channel: channelId,
    limit: String(Math.max(1, Math.min(options?.limit ?? 200, 200))),
    inclusive: "false",
  });

  if (options?.cursor) {
    params.set("cursor", options.cursor);
  }

  const payload = await requestSlackJson<{
    ok: true;
    messages?: SlackApiMessage[];
    response_metadata?: { next_cursor?: string };
  }>("conversations.history", params);

  return {
    messages: payload.messages ?? [],
    nextCursor: payload.response_metadata?.next_cursor?.trim() || null,
  };
}

export async function fetchSlackUser(userId: string): Promise<SlackUserRecord> {
  const payload = await requestSlackJson<{ ok: true; user: SlackApiUser }>(
    "users.info",
    new URLSearchParams({ user: userId })
  );

  return mapSlackUser(payload.user);
}

export async function postSlackMessage(input: {
  channelId: string;
  text: string;
}): Promise<{
  channelId: string;
  messageTs: string;
}> {
  const payload = await postSlackJson<{
    ok: true;
    channel?: string;
    ts?: string;
  }>("chat.postMessage", {
    channel: input.channelId,
    text: input.text,
    unfurl_links: false,
    unfurl_media: false,
  });

  return {
    channelId: payload.channel ?? input.channelId,
    messageTs: payload.ts ?? "",
  };
}

