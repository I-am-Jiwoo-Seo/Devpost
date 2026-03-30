import type { AnalyzeMessageInput } from "@/lib/ai/messages";
import { formatAnalyzeMessagesForPrompt } from "@/lib/ai/messages";
import type { CurrentUserContext } from "@/lib/tasks/resolve-current-user-context";

export const TASK_EXTRACTION_PROMPT_VERSION = "milestone-11-v1";

export function buildTaskExtractionPrompt(
  messages: AnalyzeMessageInput[],
  currentUser: CurrentUserContext | null
): string {
  const formattedMessages = formatAnalyzeMessagesForPrompt(messages);
  const currentUserSection = currentUser
    ? [
        `Current user display name: ${currentUser.displayName}`,
        `Known aliases: ${currentUser.aliases.join(", ")}`,
        `Workspace member match: ${currentUser.workspaceMemberName ?? "none"}`,
        `Linked workspace user id: ${currentUser.discordUserId ?? "none"}`,
        `Linked workspace display name: ${currentUser.discordDisplayName ?? "none"}`,
        `Identity resolution mode: ${currentUser.resolution}`,
      ].join("\n")
    : "Current user display name: unknown\nKnown aliases: none\nWorkspace member match: none\nLinked workspace user id: none\nLinked workspace display name: none\nIdentity resolution mode: none";
  const userScopeRules = currentUser
    ? `
- Only return proposals that represent actionable product-relevant work, meeting coordination, or concrete operational follow-up for the current user.
- Prefer the linked workspace identity as the exact source of truth for who the current user is inside this workspace.
- relevant_to_user must be true only when the current user is explicitly assigned, directly asked to act, clearly responsible, needs to make the decision, or is the obvious follow-up owner.
- relevant_to_user must be false for tasks clearly assigned to other people, broad team chatter, or work without a clear current-user responsibility.
- requires_user_action must be true only when the current user needs to act or decide.
- If you cannot justify why the current user should care, exclude the task entirely instead of returning it.
- If a linked workspace user id or linked workspace display name is provided, treat that as stronger evidence than loose mention matching.
- Use aliases only as fallback evidence when no exact linked workspace identity signal is available in the conversation.
- Treat meeting setup as actionable work when the current user is expected to schedule, create the link, confirm the time, or organize the session.
- Examples that should count as user-relevant tasks: "make the link", "schedule the sync", "set up the meeting", "send the invite", or any agreed meeting where the current user initiated or accepted ownership of the next step.
- current_user: the task belongs to the current user or requires their decision
- other_person: someone else owns it, so it should usually be excluded
- shared: the task is shared, but only include it when the current user is still expected to act
- unknown: ownership is unclear, so exclude it unless the current user is still directly asked to act
`
    : `
- No current-user identity is configured for this run, so return generally actionable work.
- relevant_to_user should default to true for any actionable task you keep.
- requires_user_action should reflect whether a human needs to act or decide, even without a specific user identity.
- owner_type may be unknown when ownership is not explicit.
`;

  return `
You are extracting actionable work from synced workspace messages for AlterMind.

Current user context:
${currentUserSection}

Rules:
- Be conservative. Ignore social chatter, greetings, jokes, vague brainstorming, and low-signal commentary.
- Only return proposals that represent actionable product-relevant work, meeting coordination, or concrete operational follow-up.
- Merge duplicate signals into a single proposal when multiple messages point to the same underlying task.
- Ground every proposal in specific source_message_ids from the provided messages.
- Prefer precise, short titles that can appear directly on a kanban board.
- Confidence must be a number from 0 to 1.
- Priority must be one of: low, medium, high, urgent.
- Type must be one of: bug, feature, task, decision, risk, question.
- A question type should mean a blocker, unresolved ambiguity, or issue requiring follow-up.
- Do not invent source_message_ids that are not present in the input.
- execution_type must be one of: automatic, user_action.
- requires_verification must be true when the task involves approvals, ownership changes, commitments, sign-off, acceptance, rejection, or any action that should be identity-verified.
- verification_type must be civic when requires_verification is true.
- verification_type must be none when requires_verification is false.
- suggested_output_type must be one of: none, checklist, message_preview, meeting_note.
- Simple informational or generation tasks such as drafting, summarizing, or creating a checklist should usually be automatic and should not require verification.
- Return at most 8 proposals.
${userScopeRules}

Proposal guidance:
- bug: something broken, failing, or clearly regressing
- feature: a requested improvement or new capability
- task: concrete execution work that should be carried out
- decision: a choice that needs explicit resolution
- risk: a likely issue or dependency that could hurt delivery
- question: blocker, unresolved requirement, or missing information
- automatic: AlterMind can generate a useful output without a human commitment or approval step
- user_action: the task needs a human to act, confirm, approve, commit, own, or decide something
- checklist: best when the output should be an execution plan
- message_preview: best when the output should be a draft message or update
- meeting_note: best when the output should be a concise summary or handoff note
- none: use when no immediate artifact is useful

Output fields:
- title
- type
- priority
- confidence
- execution_type
- requires_verification
- verification_type
- suggested_output_type
- relevant_to_user
- relevance_reason
- owner_name
- owner_type
- requires_user_action
- ai_reasoning
- why_it_matters
- source_message_ids

Messages:
${formattedMessages}
`.trim();
}

