import { DEFAULT_GEMINI_MODEL, getAnalyzeAiEnv } from "@/lib/env";

const GEMINI_API_BASE_URL =
  "https://generativelanguage.googleapis.com/v1beta/models";

interface GeminiGenerateContentResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
    finishReason?: string;
  }>;
  promptFeedback?: {
    blockReason?: string;
  };
}

export interface GeminiStructuredOutputRequest {
  prompt: string;
  responseJsonSchema: Record<string, unknown>;
  model?: string | null;
}

export interface GeminiStructuredOutputResponse {
  text: string;
  model: string;
}

interface GeminiApiErrorEnvelope {
  error?: {
    code?: number;
    message?: string;
    status?: string;
  };
}

function safeParseGeminiError(payload: string): GeminiApiErrorEnvelope {
  try {
    return JSON.parse(payload) as GeminiApiErrorEnvelope;
  } catch {
    return {};
  }
}

function isQuotaExceededError(payload: string): boolean {
  const normalizedPayload = payload.toLowerCase();
  return (
    normalizedPayload.includes("resource_exhausted") ||
    normalizedPayload.includes("quota exceeded") ||
    normalizedPayload.includes("rate limit")
  );
}

function isModelResolutionError(payload: string): boolean {
  const normalizedPayload = payload.toLowerCase();
  return (
    normalizedPayload.includes("failed with 404") ||
    normalizedPayload.includes("not found") ||
    normalizedPayload.includes("model") && normalizedPayload.includes("unknown")
  );
}

function toGeminiRequestBody(
  input: GeminiStructuredOutputRequest
): Record<string, unknown> {
  return {
    contents: [
      {
        role: "user",
        parts: [
          {
            text: input.prompt,
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.2,
      responseMimeType: "application/json",
      responseJsonSchema: input.responseJsonSchema,
    },
  };
}

async function requestStructuredOutput(
  model: string,
  apiKey: string,
  input: GeminiStructuredOutputRequest
): Promise<GeminiStructuredOutputResponse> {
  const url = `${GEMINI_API_BASE_URL}/${model}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(toGeminiRequestBody(input)),
    cache: "no-store",
  });

  if (!response.ok) {
    const errorText = await response.text();
    const parsedError = safeParseGeminiError(errorText);
    const message =
      parsedError.error?.message?.trim() || errorText || "Unknown error";

    throw new Error(
      `[ai] Gemini request failed with ${response.status}: ${message}`
    );
  }

  const json =
    (await response.json()) as GeminiGenerateContentResponse;

  return {
    text: extractCandidateText(json),
    model,
  };
}

function extractCandidateText(response: GeminiGenerateContentResponse): string {
  const text = response.candidates
    ?.flatMap((candidate) => candidate.content?.parts ?? [])
    .map((part) => part.text ?? "")
    .join("")
    .trim();

  if (text) {
    return text;
  }

  const blockReason = response.promptFeedback?.blockReason;

  if (blockReason) {
    throw new Error(
      `[ai] Gemini blocked the analysis request: ${blockReason}.`
    );
  }

  const finishReason = response.candidates?.[0]?.finishReason;

  if (finishReason && finishReason !== "STOP") {
    throw new Error(
      `[ai] Gemini did not return usable structured output (finish reason: ${finishReason}).`
    );
  }

  throw new Error("[ai] Gemini returned no structured output text.");
}

export async function generateStructuredGeminiOutput(
  input: GeminiStructuredOutputRequest
): Promise<GeminiStructuredOutputResponse> {
  const { GEMINI_API_KEY, GEMINI_MODEL } = getAnalyzeAiEnv();
  const selectedModel = input.model?.trim() || GEMINI_MODEL;

  try {
    return await requestStructuredOutput(selectedModel, GEMINI_API_KEY, input);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";
    const shouldFallback =
      selectedModel !== DEFAULT_GEMINI_MODEL &&
      (isQuotaExceededError(message) || isModelResolutionError(message));

    if (!shouldFallback) {
      throw error;
    }

    console.warn(
      `[ai] Gemini model ${selectedModel} is unavailable for this request. Falling back to ${DEFAULT_GEMINI_MODEL}.`
    );

    return requestStructuredOutput(DEFAULT_GEMINI_MODEL, GEMINI_API_KEY, input);
  }
}
