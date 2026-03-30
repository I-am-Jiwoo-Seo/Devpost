import "server-only";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";

import { logProviderAction } from "@/lib/audit/logging";
import { getOptionalCivicMcpEnv } from "@/lib/env";
import { AppProviderError, mapUnknownProviderError } from "@/lib/providers/errors";
import { withRetry } from "@/lib/providers/retry";

const TOOL_CACHE_TTL_MS = 60_000;

export interface CivicMcpToolSummary {
  name: string;
  title: string | null;
  description: string | null;
  inputSchema: Record<string, unknown> | null;
}

export interface CivicMcpResource {
  uri: string | null;
  mimeType: string | null;
  text: string | null;
  metaName: string | null;
  provider: string | null;
}

export interface CivicAuthorizationRequest {
  authorizationUrl: string;
  continueJobId: string | null;
  provider: string | null;
}

export interface CivicMcpCallResult {
  textContent: string[];
  resources: CivicMcpResource[];
  structuredContent: unknown;
  authorization: CivicAuthorizationRequest | null;
  isError: boolean;
}

interface CivicMcpTransportEnv {
  mcpUrl: string;
  token: string;
}

const toolCache = new Map<
  string,
  {
    expiresAt: number;
    tools: CivicMcpToolSummary[];
  }
>();

function getTransportEnv(overrideUrl?: string | null): CivicMcpTransportEnv {
  const civic = getOptionalCivicMcpEnv();
  const mcpUrl = overrideUrl?.trim() || civic.CIVIC_MCP_URL?.trim() || "";
  const token = civic.CIVIC_TOKEN?.trim() || "";

  if (!mcpUrl) {
    throw new AppProviderError({
      code: "civic_not_configured",
      provider: "civic",
      message: "[civic] Missing CIVIC_MCP_URL for live execution.",
      userMessage:
        "Civic MCP is not configured for this board yet. Add a board override or set CIVIC_MCP_URL on the server.",
      statusCode: 503,
    });
  }

  if (!token) {
    throw new AppProviderError({
      code: "civic_not_configured",
      provider: "civic",
      message: "[civic] Missing CIVIC_TOKEN for live execution.",
      userMessage:
        "Civic MCP is configured, but the server-side Civic token is missing. Add CIVIC_TOKEN before running live actions.",
      statusCode: 503,
    });
  }

  return {
    mcpUrl,
    token,
  };
}

async function withCivicClient<T>(
  input: CivicMcpTransportEnv & {
    operation: (client: Client) => Promise<T>;
  }
) {
  const client = new Client(
    {
      name: "altermind-civic-execution",
      version: "1.0.0",
    },
    { capabilities: {} }
  );
  const transport = new StreamableHTTPClientTransport(new URL(input.mcpUrl), {
    requestInit: {
      headers: {
        Authorization: `Bearer ${input.token}`,
        "Content-Type": "application/json",
      },
    },
  });

  try {
    await client.connect(transport);
    return await input.operation(client);
  } catch (error) {
    throw mapUnknownProviderError(error, "civic");
  } finally {
    try {
      await client.close();
    } catch {
      // Swallow close failures so the primary transport error is preserved.
    }
  }
}

function parseResources(result: Record<string, unknown>): CivicMcpResource[] {
  const content = Array.isArray(result.content) ? result.content : [];

  return content
    .map((entry) => {
      if (!entry || typeof entry !== "object" || !("resource" in entry)) {
        return null;
      }

      const resource =
        entry.resource && typeof entry.resource === "object"
          ? (entry.resource as Record<string, unknown>)
          : null;

      if (!resource) {
        return null;
      }

      const meta =
        resource._meta && typeof resource._meta === "object"
          ? (resource._meta as Record<string, unknown>)
          : null;

      return {
        uri: typeof resource.uri === "string" ? resource.uri : null,
        mimeType: typeof resource.mimeType === "string" ? resource.mimeType : null,
        text: typeof resource.text === "string" ? resource.text : null,
        metaName: meta && typeof meta.name === "string" ? meta.name : null,
        provider: meta && typeof meta.provider === "string" ? meta.provider : null,
      } satisfies CivicMcpResource;
    })
    .filter((entry): entry is CivicMcpResource => Boolean(entry));
}

function parseTextContent(result: Record<string, unknown>) {
  const content = Array.isArray(result.content) ? result.content : [];

  return content
    .map((entry) => {
      if (!entry || typeof entry !== "object" || entry.type !== "text") {
        return null;
      }

      return typeof entry.text === "string" ? entry.text : null;
    })
    .filter((entry): entry is string => Boolean(entry));
}

function parseAuthorization(resources: CivicMcpResource[]): CivicAuthorizationRequest | null {
  const authResource = resources.find((resource) => resource.metaName === "authorization_url");

  if (!authResource?.text) {
    return null;
  }

  const continueJob = resources.find((resource) => resource.metaName === "continue_job_id");

  return {
    authorizationUrl: authResource.text,
    continueJobId: continueJob?.text ?? null,
    provider: authResource.provider ?? null,
  };
}

export async function listCivicTools(input?: {
  mcpUrl?: string | null;
  refresh?: boolean;
}): Promise<CivicMcpToolSummary[]> {
  const transport = getTransportEnv(input?.mcpUrl ?? null);
  const cacheKey = transport.mcpUrl;
  const cached = toolCache.get(cacheKey);

  if (!input?.refresh && cached && cached.expiresAt > Date.now()) {
    return cached.tools;
  }

  const tools = await withRetry({
    label: "civic.list_tools",
    operation: () =>
      withCivicClient({
        ...transport,
        operation: async (client) => {
          const result = await client.listTools();

          return (result.tools ?? []).map((tool) => ({
            name: tool.name,
            title: tool.title ?? null,
            description: tool.description ?? null,
            inputSchema:
              tool.inputSchema && typeof tool.inputSchema === "object"
                ? (tool.inputSchema as Record<string, unknown>)
                : null,
          }));
        },
      }),
    onRetry({ attempt, delayMs, error }) {
      logProviderAction(
        "civic_list_tools_retry",
        {
          attempt,
          delayMs,
          error: error instanceof Error ? error.message : "Unknown retry error",
        },
        "warn"
      );
    },
  });

  if (process.env.NODE_ENV !== "production") {
    logProviderAction("civic_tools_discovered", {
      count: tools.length,
      toolNames: tools.map((tool) => tool.name),
    });
  }

  toolCache.set(cacheKey, {
    expiresAt: Date.now() + TOOL_CACHE_TTL_MS,
    tools,
  });

  return tools;
}

export async function callCivicTool(input: {
  mcpUrl?: string | null;
  toolName: string;
  args: Record<string, unknown>;
  metadata?: Record<string, unknown>;
}): Promise<CivicMcpCallResult> {
  const transport = getTransportEnv(input.mcpUrl ?? null);

  return withRetry({
    label: `civic.call_tool.${input.toolName}`,
    operation: () =>
      withCivicClient({
        ...transport,
        operation: async (client) => {
          const rawResult = (await client.callTool({
            name: input.toolName,
            arguments: input.args,
          })) as Record<string, unknown>;
          const resources = parseResources(rawResult);
          const textContent = parseTextContent(rawResult);
          const authorization = parseAuthorization(resources);

          return {
            textContent,
            resources,
            structuredContent:
              "structuredContent" in rawResult ? rawResult.structuredContent : null,
            authorization,
            isError: rawResult.isError === true,
          } satisfies CivicMcpCallResult;
        },
      }),
    onRetry({ attempt, delayMs, error }) {
      logProviderAction(
        "civic_call_retry",
        {
          toolName: input.toolName,
          attempt,
          delayMs,
          metadata: input.metadata ?? null,
          error: error instanceof Error ? error.message : "Unknown retry error",
        },
        "warn"
      );
    },
  });
}
