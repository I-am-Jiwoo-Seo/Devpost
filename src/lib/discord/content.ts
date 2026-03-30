import type { DiscordApiMessage } from "@/lib/discord/types";

const EMPTY_CONTENT_SENTINELS = new Set(["(no text content)", "[No readable text]"]);
const DISCORD_SYSTEM_TYPE_LABELS: Record<number, string> = {
  1: "Recipient add",
  2: "Recipient remove",
  3: "Call",
  4: "Channel name change",
  5: "Channel icon change",
  6: "Channel pinned message",
  7: "Guild member join",
  8: "Nitro boost",
  9: "Nitro boost tier 1",
  10: "Nitro boost tier 2",
  11: "Nitro boost tier 3",
  12: "Channel follow add",
  18: "Thread created",
  19: "Reply",
  20: "Chat input command",
  21: "Thread starter message",
  22: "Guild invite reminder",
  23: "Context menu command",
  24: "Auto moderation action",
  25: "Role subscription purchase",
};

export interface DiscordMessagePresentation {
  content: string;
  contentHint?: string;
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }

  return {};
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function readString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function truncateList(values: string[], limit = 2): string {
  const visible = values.slice(0, limit).join(", ");
  return values.length > limit ? `${visible}, ...` : visible;
}

function isMeaningfulText(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim().length > 0 && !EMPTY_CONTENT_SENTINELS.has(value.trim());
}

function normalizePlainText(value: string | null | undefined): string | null {
  return isMeaningfulText(value) ? value.trim() : null;
}

function dedupeNonEmpty(values: Array<string | null | undefined>): string[] {
  return Array.from(
    new Set(values.map((value) => normalizePlainText(value)).filter((value): value is string => Boolean(value)))
  );
}

function joinReadableParts(values: string[]): string | null {
  const cleaned = dedupeNonEmpty(values);
  return cleaned.length ? cleaned.join(" | ") : null;
}

export function extractDiscordAttachmentLabels(payload: Record<string, unknown>): string[] {
  return asArray(payload.attachments)
    .map((attachment) => {
      const record = asRecord(attachment);
      return readString(record.filename) ?? readString(record.url) ?? readString(record.proxy_url);
    })
    .filter((value): value is string => Boolean(value));
}

export function extractDiscordEmbedTextParts(payload: Record<string, unknown>): string[] {
  return asArray(payload.embeds)
    .flatMap((embed) => {
      const record = asRecord(embed);
      const provider = asRecord(record.provider);
      const fieldParts = asArray(record.fields)
        .map((field) => {
          const fieldRecord = asRecord(field);
          const name = readString(fieldRecord.name);
          const value = readString(fieldRecord.value);
          return name && value ? `${name}: ${value}` : name ?? value;
        })
        .filter((value): value is string => Boolean(value));

      return dedupeNonEmpty([
        readString(record.title),
        readString(record.description),
        ...fieldParts,
        readString(record.url),
        readString(provider.name),
      ]);
    });
}

export function extractDiscordStickerNames(payload: Record<string, unknown>): string[] {
  return asArray(payload.sticker_items)
    .map((sticker) => readString(asRecord(sticker).name))
    .filter((value): value is string => Boolean(value));
}

function summarizeAttachments(labels: string[]): DiscordMessagePresentation {
  if (labels.length === 1) {
    return {
      content: `[Attachment] ${labels[0]}`,
      contentHint: "Attachment",
    };
  }

  if (labels.length > 1) {
    return {
      content: `[${labels.length} Attachments] ${truncateList(labels)}`,
      contentHint: "Attachments",
    };
  }

  return {
    content: "[Attachment] Media upload",
    contentHint: "Attachment",
  };
}

function summarizeEmbeds(parts: string[]): DiscordMessagePresentation {
  const readable = joinReadableParts(parts);

  if (readable) {
    return {
      content: readable,
      contentHint: "Embed",
    };
  }

  return {
    content: "[Embed] Rich preview",
    contentHint: "Embed",
  };
}

function summarizeStickers(names: string[]): DiscordMessagePresentation {
  if (names.length === 1) {
    return {
      content: `[Sticker] ${names[0]}`,
      contentHint: "Sticker",
    };
  }

  if (names.length > 1) {
    return {
      content: `[${names.length} Stickers] ${truncateList(names)}`,
      contentHint: "Stickers",
    };
  }

  return {
    content: "[Sticker message]",
    contentHint: "Sticker",
  };
}

function summarizeSystemMessage(payload: Record<string, unknown>): DiscordMessagePresentation {
  const type = typeof payload.type === "number" ? payload.type : null;
  const label = type !== null ? DISCORD_SYSTEM_TYPE_LABELS[type] : null;

  return {
    content: label ? `[System message] ${label}` : "[System message]",
    contentHint: "System",
  };
}

export function getDiscordMessagePresentation(
  payloadLike: Record<string, unknown> | DiscordApiMessage | null | undefined,
  storedContent?: string | null
): DiscordMessagePresentation {
  const payload = asRecord(payloadLike);
  const plainText = normalizePlainText(storedContent) ?? normalizePlainText(readString(payload.content));

  if (plainText) {
    return { content: plainText };
  }

  const embedParts = extractDiscordEmbedTextParts(payload);
  if (embedParts.length || asArray(payload.embeds).length) {
    return summarizeEmbeds(embedParts);
  }

  const attachmentLabels = extractDiscordAttachmentLabels(payload);
  if (attachmentLabels.length || asArray(payload.attachments).length) {
    return summarizeAttachments(attachmentLabels);
  }

  const stickerNames = extractDiscordStickerNames(payload);
  if (stickerNames.length || asArray(payload.sticker_items).length) {
    return summarizeStickers(stickerNames);
  }

  if (typeof payload.type === "number" && payload.type !== 0) {
    return summarizeSystemMessage(payload);
  }

  return {
    content: "[No readable text]",
    contentHint: "Fallback",
  };
}

// REST message fetches use a bot token. If Discord content keeps arriving empty,
// verify the bot has channel read access and the Message Content privileged intent enabled.
