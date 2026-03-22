import { AppProviderError } from "@/lib/providers/errors";

const executionLocks = new Map<string, number>();
const DEFAULT_LOCK_TTL_MS = 60_000;

function cleanup(now: number) {
  for (const [key, expiresAt] of executionLocks.entries()) {
    if (expiresAt <= now) {
      executionLocks.delete(key);
    }
  }
}

export function getWorkflowExecutionKey(input: {
  actorId: string;
  runId: string;
  type: "workflow" | "tool";
  action: string;
}) {
  return `${input.actorId}:${input.runId}:${input.type}:${input.action}`;
}

export async function withExecutionLock<T>(
  key: string,
  operation: () => Promise<T>,
  ttlMs = DEFAULT_LOCK_TTL_MS
): Promise<T> {
  const now = Date.now();
  cleanup(now);

  if (executionLocks.has(key)) {
    throw new AppProviderError({
      code: "duplicate_execution_blocked",
      provider: "workflow",
      message: `[workflow] Duplicate execution blocked for ${key}.`,
      userMessage:
        "This workflow step is already running. Wait for it to finish before retrying.",
      statusCode: 409,
    });
  }

  executionLocks.set(key, now + ttlMs);

  try {
    return await operation();
  } finally {
    executionLocks.delete(key);
  }
}
