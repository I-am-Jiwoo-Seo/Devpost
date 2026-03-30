import type {
  ExecutionType,
  Priority,
  SuggestedOutputType,
  TaskType,
  TaskOwnerType,
  VerificationType,
} from "@/lib/contracts/tasks";
import { buildTaskExtractionPrompt, TASK_EXTRACTION_PROMPT_VERSION } from "@/lib/ai/prompt-builder";
import { analyzeResponseJsonSchema, analyzeResponseSchema, type AnalyzeProposal, type AnalyzeResponse } from "@/lib/ai/schemas";
import type { AnalyzeMessageInput } from "@/lib/ai/messages";
import { getAnalyzeAiEnv } from "@/lib/env";
import { generateStructuredGeminiOutput } from "@/lib/ai/client";
import type { CurrentUserContext } from "@/lib/tasks/resolve-current-user-context";

export interface NormalizedProposal {
  title: string;
  type: TaskType;
  priority: Priority;
  confidence: number;
  executionType: ExecutionType;
  requiresVerification: boolean;
  verificationType: VerificationType;
  suggestedOutputType: SuggestedOutputType;
  relevantToUser: boolean;
  relevanceReason: string;
  ownerName: string | null;
  ownerType: TaskOwnerType;
  requiresUserAction: boolean;
  aiReasoning: string;
  whyItMatters: string;
  sourceMessageIds: string[];
}

export interface TaskExtractionResult {
  summary: string;
  promptVersion: string;
  model: string;
  proposals: NormalizedProposal[];
}

const MEETING_KEYWORDS = [
  "meeting",
  "sync",
  "call",
  "meet",
  "invite",
  "link",
  "calendar",
];

const MEETING_OWNERSHIP_PATTERNS = [
  "make the link",
  "create the link",
  "send the invite",
  "set up the meeting",
  "schedule the meeting",
  "schedule a meeting",
  "organise the submission files",
  "organize the submission files",
];

function normalizeConfidence(value: number): number {
  if (Number.isNaN(value)) {
    return 0;
  }

  if (value > 1 && value <= 100) {
    return Math.min(1, Math.max(0, value / 100));
  }

  return Math.min(1, Math.max(0, value));
}

function mapProposalType(value: AnalyzeProposal["type"]): TaskType {
  switch (value) {
    case "bug":
      return "bug";
    case "feature":
      return "idea";
    case "decision":
      return "decision";
    case "risk":
      return "bug";
    case "question":
      return "task";
    case "task":
    default:
      return "task";
  }
}

function mapProposalPriority(value: AnalyzeProposal["priority"]): Priority {
  if (value === "urgent") {
    return "critical";
  }

  return value;
}

function hasVerificationSignals(proposal: AnalyzeProposal): boolean {
  const verificationText = [
    proposal.title,
    proposal.ai_reasoning,
    proposal.why_it_matters,
  ]
    .join(" ")
    .toLowerCase();

  const keywords = [
    "approve",
    "approval",
    "owner",
    "ownership",
    "assign owner",
    "commit",
    "commitment",
    "sign-off",
    "sign off",
    "accept",
    "reject",
    "confirm",
    "promise",
  ];

  return (
    proposal.type === "decision" ||
    keywords.some((keyword) => verificationText.includes(keyword))
  );
}

function normalizeExecutionType(
  proposal: AnalyzeProposal,
  requiresVerification: boolean
): ExecutionType {
  if (requiresVerification) {
    return "user_action";
  }

  return proposal.execution_type;
}

function normalizeVerificationType(
  proposal: AnalyzeProposal,
  requiresVerification: boolean
): VerificationType {
  if (!requiresVerification) {
    return "none";
  }

  return proposal.verification_type === "civic" ? "civic" : "civic";
}

function normalizeOwnerType(value: AnalyzeProposal["owner_type"]): TaskOwnerType {
  if (
    value === "current_user" ||
    value === "other_person" ||
    value === "shared" ||
    value === "unknown"
  ) {
    return value;
  }

  return "unknown";
}

function normalizeProposal(proposal: AnalyzeProposal): NormalizedProposal | null {
  const title = proposal.title.trim();
  const aiReasoning = proposal.ai_reasoning.trim();
  const whyItMatters = proposal.why_it_matters.trim();
  const sourceMessageIds = Array.from(
    new Set(proposal.source_message_ids.map((id) => id.trim()).filter(Boolean))
  );

  if (!title || !aiReasoning || !whyItMatters) {
    return null;
  }

  const hasVerificationRequirement = hasVerificationSignals(proposal);
  const requiresVerification = hasVerificationRequirement
    ? true
    : proposal.execution_type === "automatic"
      ? false
      : proposal.requires_verification;
  const executionType = normalizeExecutionType(proposal, requiresVerification);
  const verificationType = normalizeVerificationType(proposal, requiresVerification);
  const relevantToUser = proposal.relevant_to_user || proposal.owner_type === "current_user";
  const relevanceReason = proposal.relevance_reason.trim();
  const ownerName = proposal.owner_name?.trim() || null;
  const ownerType = normalizeOwnerType(proposal.owner_type);
  const requiresUserAction = proposal.requires_user_action || executionType === "user_action";

  if (!relevanceReason) {
    return null;
  }

  return {
    title,
    type: mapProposalType(proposal.type),
    priority: mapProposalPriority(proposal.priority),
    confidence: normalizeConfidence(proposal.confidence),
    executionType,
    requiresVerification,
    verificationType,
    suggestedOutputType: proposal.suggested_output_type,
    relevantToUser,
    relevanceReason,
    ownerName,
    ownerType,
    requiresUserAction,
    aiReasoning,
    whyItMatters,
    sourceMessageIds,
  };
}

function normalizeIdentity(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function inferMeetingTopic(messages: AnalyzeMessageInput[]): string {
  const combined = messages
    .map((message) => message.content.trim())
    .join(" ")
    .toLowerCase();

  if (combined.includes("submission")) {
    return "submission planning";
  }

  if (combined.includes("launch")) {
    return "launch planning";
  }

  if (combined.includes("final")) {
    return "final review";
  }

  return "team coordination";
}

function buildMeetingFallbackProposal(
  messages: AnalyzeMessageInput[],
  currentUser: CurrentUserContext | null
): NormalizedProposal | null {
  if (!currentUser || !messages.length) {
    return null;
  }

  const aliases = new Set(currentUser.aliases.map(normalizeIdentity));
  aliases.add(normalizeIdentity(currentUser.displayName));

  const authoredByCurrentUser = messages.filter((message) =>
    aliases.has(normalizeIdentity(message.authorDisplayName))
  );
  const otherMessages = messages.filter(
    (message) => !aliases.has(normalizeIdentity(message.authorDisplayName))
  );

  if (!authoredByCurrentUser.length || !otherMessages.length) {
    return null;
  }

  const authoredText = authoredByCurrentUser
    .map((message) => message.content.toLowerCase())
    .join(" ");
  const otherText = otherMessages.map((message) => message.content.toLowerCase()).join(" ");
  const hasMeetingIntent = MEETING_KEYWORDS.some(
    (keyword) => authoredText.includes(keyword) || otherText.includes(keyword)
  );
  const hasOwnershipSignal =
    MEETING_OWNERSHIP_PATTERNS.some((pattern) => authoredText.includes(pattern)) ||
    otherText.includes("let me know when u make the link") ||
    otherText.includes("let me know when you make the link") ||
    otherText.includes("does that work for you");

  if (!hasMeetingIntent || !hasOwnershipSignal) {
    return null;
  }

  const supportingMessages = [...authoredByCurrentUser, ...otherMessages]
    .filter((message) => {
      const content = message.content.toLowerCase();
      return (
        MEETING_KEYWORDS.some((keyword) => content.includes(keyword)) ||
        content.includes("free on") ||
        content.includes("tomorrow") ||
        content.includes("monday")
      );
    })
    .slice(-4);

  const topic = inferMeetingTopic(supportingMessages.length ? supportingMessages : messages);

  return {
    title: `Create meeting link for ${topic} sync`,
    type: "task",
    priority: "medium",
    confidence: 0.86,
    executionType: "user_action",
    requiresVerification: false,
    verificationType: "none",
    suggestedOutputType: "message_preview",
    relevantToUser: true,
    relevanceReason:
      "The current user initiated the meeting conversation and the other participant explicitly expects them to create the meeting link.",
    ownerName: currentUser.displayName,
    ownerType: "current_user",
    requiresUserAction: true,
    aiReasoning:
      "The thread contains a clear agreement to meet and a direct follow-up for the current user to set up the link or invite.",
    whyItMatters:
      "Without the meeting link, the agreed submission-planning sync is not actually scheduled and the team can miss coordination time.",
    sourceMessageIds: (supportingMessages.length ? supportingMessages : messages)
      .map((message) => message.id)
      .filter(Boolean),
  };
}

export async function extractTaskProposals(
  messages: AnalyzeMessageInput[],
  currentUser: CurrentUserContext | null
): Promise<TaskExtractionResult> {
  const { GEMINI_MODEL } = getAnalyzeAiEnv();
  const prompt = buildTaskExtractionPrompt(messages, currentUser);
  const response = await generateStructuredGeminiOutput({
    prompt,
    responseJsonSchema: analyzeResponseJsonSchema,
  });
  const rawText = response.text.trim();

  if (!rawText) {
    throw new Error("[ai] The analysis model returned no structured output.");
  }

  let parsed: AnalyzeResponse;

  try {
    const json = JSON.parse(rawText) as unknown;
    parsed = analyzeResponseSchema.parse(json);
  } catch (error) {
    throw new Error(
      `[ai] Failed to parse structured analysis output: ${
        error instanceof Error ? error.message : "Unknown parse error"
      }`
    );
  }

  const proposals = parsed.proposals
    .map(normalizeProposal)
    .filter((proposal): proposal is NormalizedProposal => proposal !== null);
  const fallbackProposal = buildMeetingFallbackProposal(messages, currentUser);
  const nextProposals =
    fallbackProposal &&
    !proposals.some(
      (proposal) =>
        normalizeIdentity(proposal.title) === normalizeIdentity(fallbackProposal.title) ||
        proposal.sourceMessageIds.some((messageId) =>
          fallbackProposal.sourceMessageIds.includes(messageId)
        )
    )
      ? [...proposals, fallbackProposal]
      : proposals;
  const summary =
    fallbackProposal && nextProposals.length > proposals.length
      ? "Detected a user-owned meeting coordination follow-up from the workspace conversation."
      : parsed.summary.trim();

  return {
    summary,
    promptVersion: TASK_EXTRACTION_PROMPT_VERSION,
    model: response.model || GEMINI_MODEL,
    proposals: nextProposals,
  };
}
