import { isRetryableProviderError } from "@/lib/providers/errors";

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function withRetry<T>(input: {
  label: string;
  operation: () => Promise<T>;
  maxAttempts?: number;
  baseDelayMs?: number;
  shouldRetry?: (error: unknown) => boolean;
  onRetry?: (details: {
    attempt: number;
    maxAttempts: number;
    delayMs: number;
    label: string;
    error: unknown;
  }) => void;
}): Promise<T> {
  const maxAttempts = input.maxAttempts ?? 3;
  const baseDelayMs = input.baseDelayMs ?? 400;
  const shouldRetry = input.shouldRetry ?? isRetryableProviderError;

  let attempt = 0;

  while (attempt < maxAttempts) {
    attempt += 1;

    try {
      return await input.operation();
    } catch (error) {
      if (attempt >= maxAttempts || !shouldRetry(error)) {
        throw error;
      }

      const delayMs = baseDelayMs * 2 ** (attempt - 1);
      input.onRetry?.({
        attempt,
        maxAttempts,
        delayMs,
        label: input.label,
        error,
      });
      await sleep(delayMs);
    }
  }

  throw new Error(`[providers] ${input.label} exhausted retry attempts.`);
}
