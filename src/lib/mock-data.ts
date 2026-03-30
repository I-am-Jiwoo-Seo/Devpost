import {
  Board,
  BoardStats,
  Priority,
  SuggestedAction,
  Task,
  TaskStatus,
  TaskType,
  TimelineEvent,
} from "@/lib/types";

// Temporary fallback demo data for the UI prototype.
// Milestone 1 routes now load through src/lib/repositories/board-queries.ts first
// and only use this file when Supabase data is missing or unavailable.


const createAction = (
  id: string,
  kind: SuggestedAction["kind"],
  label: string,
  description: string
): SuggestedAction => ({
  id,
  kind,
  label,
  description,
});

const createTimelineEvent = (
  id: string,
  timestamp: string,
  title: string,
  description: string,
  actor: string
): TimelineEvent => ({
  id,
  timestamp,
  title,
  description,
  actor,
});

const sharedActions = (taskId: string): SuggestedAction[] => [
  createAction(
    `${taskId}-draft`,
    "draft_message",
    "Draft message",
    "Prepare a grounded Discord update using the source discussion."
  ),
  createAction(
    `${taskId}-meeting`,
    "schedule_meeting",
    "Schedule meeting",
    "Create a lightweight alignment slot around blockers or decisions."
  ),
  createAction(
    `${taskId}-owner`,
    "assign_owner",
    "Assign owner",
    "Route execution to the teammate most aligned to the work."
  ),
  createAction(
    `${taskId}-checklist`,
    "generate_checklist",
    "Generate checklist",
    "Turn the detected work into an execution-ready checklist."
  ),
];

const createTask = (task: Task): Task => ({
  ...task,
  nextMoves: task.nextMoves.length ? task.nextMoves : sharedActions(task.id),
});

export const taskStatusOrder: TaskStatus[] = [
  "waiting_approval",
  "executed",
  "dismissed",
];

const boards: Board[] = [];

boards.push({
  id: "ai-encode-hackathon",
  name: "AI Encode Hackathon",
  subtitle:
    "Launch room for product, demo, and delivery decisions across the hackathon week.",
  serverIcon: "AE",
  category: "Hackathon",
  lastSyncedAt: "2026-03-20T10:22:00.000Z",
  aiSummary:
    "AI tracks demo risks, scope cuts, and sponsor-facing updates across the hackathon workspace.",
  lastMessageAt: "2026-03-20T10:12:00.000Z",
  channels: [
    {
      id: "ae-general",
      name: "general",
      purpose: "Cross-team coordination and updates",
      linkedMessageCount: 214,
      isSelected: true,
    },
    {
      id: "ae-product",
      name: "product-strategy",
      purpose: "Scope, judging criteria, and delivery decisions",
      linkedMessageCount: 168,
      isSelected: true,
    },
    {
      id: "ae-frontend",
      name: "frontend",
      purpose: "Dashboard UI and interaction work",
      linkedMessageCount: 193,
      isSelected: true,
    },
    {
      id: "ae-backend",
      name: "backend",
      purpose: "Inference orchestration and pipeline issues",
      linkedMessageCount: 154,
      isSelected: true,
    },
    {
      id: "ae-demo",
      name: "demo-day",
      purpose: "Demo plan, run-of-show, and rehearsal notes",
      linkedMessageCount: 121,
      isSelected: true,
    },
    {
      id: "ae-sponsors",
      name: "sponsors",
      purpose: "Stakeholder requests and external updates",
      linkedMessageCount: 58,
      isSelected: false,
    },
  ],
  members: [
    {
      id: "nora",
      name: "Nora Patel",
      role: "Product Lead",
      avatarFallback: "NP",
      focus: "Demo narrative and scope decisions",
    },
    {
      id: "isaac",
      name: "Isaac Chen",
      role: "Frontend Engineer",
      avatarFallback: "IC",
      focus: "Dashboard UI and polish",
    },
    {
      id: "priya",
      name: "Priya Rao",
      role: "ML Engineer",
      avatarFallback: "PR",
      focus: "Detection quality and reasoning traces",
    },
    {
      id: "marcus",
      name: "Marcus Bell",
      role: "Ops Coordinator",
      avatarFallback: "MB",
      focus: "Deadlines, sponsor updates, and logistics",
    },
  ],
  tasks: [
    createTask({
      id: "ae-task-1",
      boardId: "ai-encode-hackathon",
      title: "Clarify judging criteria for the live demo flow",
      type: "deadline",
      status: "waiting_approval",
      priority: "high",
      confidence: 0.82,
      latestUpdate:
        "AI surfaced conflicting assumptions between demo-day and sponsor threads.",
      aiReasoning:
        "Multiple messages reference presentation constraints, but the team is using two different interpretations of what judges expect to see live.",
      whyItMatters:
        "A mismatched demo plan creates late-stage rework across the deck, narration, and live product flow.",
      dueDate: "2026-03-20",
      sourceChannelIds: ["ae-demo", "ae-product"],
      sourceMessages: [
        {
          id: "ae-task-1-msg-1",
          channelId: "ae-demo",
          userName: "Nora Patel",
          timestamp: "2026-03-20T08:54:00.000Z",
          content:
            "If judges only care about the agent workflow, we should shorten the dashboard walkthrough and keep the Discord traceability bit to one line.",
          highlights: ["judges only care about the agent workflow"],
        },
        {
          id: "ae-task-1-msg-2",
          channelId: "ae-product",
          userName: "Priya Rao",
          timestamp: "2026-03-20T09:01:00.000Z",
          content:
            "I thought we were explicitly scoring on explainability, so the source-message trace needs to stay visible in the demo.",
          highlights: ["scoring on explainability", "source-message trace"],
        },
        {
          id: "ae-task-1-msg-3",
          channelId: "ae-demo",
          userName: "Marcus Bell",
          timestamp: "2026-03-20T09:07:00.000Z",
          content:
            "Sponsor check-in asked whether we can show the approval gate as a human-in-the-loop moment. That sounds important to keep.",
          highlights: ["approval gate as a human-in-the-loop moment"],
        },
      ],
      timeline: [
        createTimelineEvent(
          "ae-task-1-event-1",
          "2026-03-20T09:08:00.000Z",
          "Task detected",
          "AI detected a deadline-sensitive ambiguity around judging criteria.",
          "Altermind AI"
        ),
      ],
      nextMoves: [],
      outputs: [
        {
          id: "ae-task-1-output-1",
          title: "Message Preview",
          kind: "message_preview",
          content:
            "Can someone confirm the exact judging criteria for the live demo so we lock the walkthrough length and traceability section?",
        },
      ],
    }),
    createTask({
      id: "ae-task-2",
      boardId: "ai-encode-hackathon",
      title: "Confirm scope cut for Civic login from the final demo",
      type: "decision",
      status: "waiting_approval",
      priority: "high",
      confidence: 0.91,
      latestUpdate:
        "AI grouped repeated requests to de-risk the demo by removing non-core authentication work.",
      aiReasoning:
        "The team has already described Civic login as non-blocking in three messages, but no explicit approval checkpoint exists yet.",
      whyItMatters:
        "An approved scope cut protects delivery and keeps engineering focused on the AI workflow board.",
      sourceChannelIds: ["ae-product", "ae-frontend", "ae-general"],
      sourceMessages: [
        {
          id: "ae-task-2-msg-1",
          channelId: "ae-product",
          userName: "Nora Patel",
          timestamp: "2026-03-20T07:42:00.000Z",
          content:
            "For MVP I'm fine shipping without Civic login if it saves us time for the task drawer and execution support states.",
          highlights: ["shipping without Civic login", "MVP"],
        },
        {
          id: "ae-task-2-msg-2",
          channelId: "ae-frontend",
          userName: "Isaac Chen",
          timestamp: "2026-03-20T07:55:00.000Z",
          content:
            "Authentication UI keeps pulling time away from the real hero page. I'd rather polish the board and traceability flow.",
          highlights: ["real hero page", "traceability flow"],
        },
        {
          id: "ae-task-2-msg-3",
          channelId: "ae-general",
          userName: "Marcus Bell",
          timestamp: "2026-03-20T08:03:00.000Z",
          content:
            "If everyone agrees, we should explicitly mark Civic login as post-hackathon rather than leaving it half-done.",
          highlights: ["explicitly mark Civic login as post-hackathon"],
        },
      ],
      timeline: [
        createTimelineEvent(
          "ae-task-2-event-1",
          "2026-03-20T08:05:00.000Z",
          "Task detected",
          "AI grouped scope-cut language into a single approval item.",
          "Altermind AI"
        ),
        createTimelineEvent(
          "ae-task-2-event-2",
          "2026-03-20T08:12:00.000Z",
          "Approval requested",
          "Task moved to waiting for approval so a lead can confirm the scope decision.",
          "Altermind AI"
        ),
      ],
      nextMoves: [],
      outputs: [
        {
          id: "ae-task-2-output-1",
          title: "Checklist Preview",
          kind: "checklist",
          content:
            "1. Remove login CTA from demo flow. 2. Update board copy to note mock access. 3. Capture Civic auth as post-hackathon follow-up.",
        },
      ],
    }),
    createTask({
      id: "ae-task-3",
      boardId: "ai-encode-hackathon",
      title: "Draft sponsor update for the 11:30 checkpoint",
      type: "task",
      status: "waiting_approval",
      priority: "medium",
      confidence: 0.77,
      latestUpdate:
        "Detected from sponsor-thread asks for a concise progress note with blockers and demo readiness.",
      aiReasoning:
        "Stakeholder-facing communication is being assembled ad hoc across threads, which usually causes inconsistencies in status reporting.",
      whyItMatters:
        "A clean sponsor update keeps external stakeholders aligned without interrupting the build team repeatedly.",
      sourceChannelIds: ["ae-sponsors", "ae-general"],
      sourceMessages: [
        {
          id: "ae-task-3-msg-1",
          channelId: "ae-sponsors",
          userName: "Marcus Bell",
          timestamp: "2026-03-20T08:18:00.000Z",
          content:
            "They want a short note before lunch covering what is working, what still needs approval, and whether the demo is stable.",
          highlights: ["what still needs approval", "whether the demo is stable"],
        },
        {
          id: "ae-task-3-msg-2",
          channelId: "ae-general",
          userName: "Nora Patel",
          timestamp: "2026-03-20T08:22:00.000Z",
          content:
            "Let's keep the sponsor message tight and avoid mentioning any integrations we intentionally deferred.",
          highlights: ["avoid mentioning any integrations we intentionally deferred"],
        },
      ],
      timeline: [
        createTimelineEvent(
          "ae-task-3-event-1",
          "2026-03-20T08:24:00.000Z",
          "Task detected",
          "AI created a communication task grounded in sponsor and team discussion.",
          "Altermind AI"
        ),
        createTimelineEvent(
          "ae-task-3-event-2",
          "2026-03-20T08:27:00.000Z",
          "Suggested next move generated",
          "A draft-message action was prepared for a quick approval pass.",
          "Altermind AI"
        ),
      ],
      nextMoves: [],
      outputs: [
        {
          id: "ae-task-3-output-1",
          title: "Message Preview",
          kind: "message_preview",
          content:
            "Quick checkpoint: the board, approval gate, and traceable task drawer are in place. Remaining risks are demo wording and one frontend bug fix already in progress.",
        },
      ],
    }),
    createTask({
      id: "ae-task-4",
      boardId: "ai-encode-hackathon",
      title: "Produce landing-page checklist for the judging flow",
      type: "task",
      status: "executed",
      priority: "high",
      confidence: 0.86,
      assigneeId: "isaac",
      latestUpdate:
        "Reasoning and UX requests have converged on a clear checklist for the product overview surface.",
      aiReasoning:
        "The team has enough repeated signals to break the landing flow into a concrete checklist without additional discovery.",
      whyItMatters:
        "The first screen shapes how quickly judges understand that work is AI-detected, grounded, and approval-aware.",
      sourceChannelIds: ["ae-frontend", "ae-product"],
      sourceMessages: [
        {
          id: "ae-task-4-msg-1",
          channelId: "ae-frontend",
          userName: "Isaac Chen",
          timestamp: "2026-03-19T21:18:00.000Z",
          content:
            "I need the exact hero bullets for the board so I can stop rewriting the overview surface every hour.",
          highlights: ["exact hero bullets", "overview surface"],
        },
        {
          id: "ae-task-4-msg-2",
          channelId: "ae-product",
          userName: "Nora Patel",
          timestamp: "2026-03-19T21:26:00.000Z",
          content:
            "The key points are AI-detected work, human approval checkpoints, and execution support once approved.",
          highlights: [
            "AI-detected work",
            "human approval checkpoints",
            "execution support",
          ],
        },
        {
          id: "ae-task-4-msg-3",
          channelId: "ae-frontend",
          userName: "Priya Rao",
          timestamp: "2026-03-19T21:33:00.000Z",
          content:
            "Please keep source-message traceability visible above the fold or it won't read as trustworthy.",
          highlights: ["source-message traceability visible"],
        },
      ],
      timeline: [
        createTimelineEvent(
          "ae-task-4-event-1",
          "2026-03-19T21:35:00.000Z",
          "Task detected",
          "AI detected a repeatable execution task from design and product discussion.",
          "Altermind AI"
        ),
        createTimelineEvent(
          "ae-task-4-event-2",
          "2026-03-20T07:15:00.000Z",
          "Owner assigned",
          "Isaac was suggested as owner based on channel activity and current focus.",
          "Altermind AI"
        ),
        createTimelineEvent(
          "ae-task-4-event-3",
          "2026-03-20T07:22:00.000Z",
          "Execution started",
          "Task is structured enough to start without further approval.",
          "Altermind AI"
        ),
      ],
      nextMoves: [],
      outputs: [
        {
          id: "ae-task-4-output-1",
          title: "Checklist Preview",
          kind: "checklist",
          content:
            "1. Define hero proof points. 2. Show selected channels. 3. Surface approval gate. 4. Highlight source-message grounding. 5. Add CTA into board.",
        },
      ],
    }),
    createTask({
      id: "ae-task-5",
      boardId: "ai-encode-hackathon",
      title: "Fix stale progress state in the demo timer card",
      type: "bug",
      status: "executed",
      priority: "critical",
      confidence: 0.89,
      assigneeId: "isaac",
      latestUpdate:
        "The same UI regression was reported in both frontend and demo-day channels after the last polish pass.",
      aiReasoning:
        "The bug is concrete, reproducible, and already described with enough detail for immediate execution.",
      whyItMatters:
        "A frozen progress state during the demo makes the board look unreliable at the exact moment trust matters most.",
      sourceChannelIds: ["ae-frontend", "ae-demo"],
      sourceMessages: [
        {
          id: "ae-task-5-msg-1",
          channelId: "ae-frontend",
          userName: "Isaac Chen",
          timestamp: "2026-03-20T08:41:00.000Z",
          content:
            "The timer card keeps showing the previous step until a full refresh. I suspect the latest state badge is not re-rendering.",
          highlights: ["showing the previous step until a full refresh"],
        },
        {
          id: "ae-task-5-msg-2",
          channelId: "ae-demo",
          userName: "Nora Patel",
          timestamp: "2026-03-20T08:44:00.000Z",
          content:
            "I clicked between tasks during rehearsal and the progress indicator lagged behind by one state.",
          highlights: ["progress indicator lagged behind by one state"],
        },
      ],
      timeline: [
        createTimelineEvent(
          "ae-task-5-event-1",
          "2026-03-20T08:45:00.000Z",
          "Bug detected",
          "AI linked duplicated bug reports into one execution-ready task.",
          "Altermind AI"
        ),
        createTimelineEvent(
          "ae-task-5-event-2",
          "2026-03-20T08:49:00.000Z",
          "Execution started",
          "The task was prioritized for immediate work before the next rehearsal.",
          "Altermind AI"
        ),
      ],
      nextMoves: [],
      outputs: [
        {
          id: "ae-task-5-output-1",
          title: "Meeting Note",
          kind: "meeting_note",
          content:
            "Rehearsal risk: task progress card occasionally lags after task switching. Resolve before final walkthrough.",
        },
      ],
    }),
    createTask({
      id: "ae-task-6",
      boardId: "ai-encode-hackathon",
      title: "Compile a 90-second demo narrative from Discord updates",
      type: "task",
      status: "executed",
      priority: "high",
      confidence: 0.84,
      assigneeId: "nora",
      latestUpdate:
        "Owner is consolidating the story arc around detection, approval, and execution support.",
      executionStatus: "Draft narrative prepared and awaiting final review",
      aiReasoning:
        "Discussion is converging on a stable narrative, and the source material is already grounded in channel updates.",
      whyItMatters:
        "A concise narrative is what turns the board from a feature list into a clear product story during judging.",
      sourceChannelIds: ["ae-demo", "ae-general", "ae-product"],
      sourceMessages: [
        {
          id: "ae-task-6-msg-1",
          channelId: "ae-demo",
          userName: "Nora Patel",
          timestamp: "2026-03-20T06:52:00.000Z",
          content:
            "The story should start with Discord noise, then show AI detection, then human approval, then the task moving into execution.",
          highlights: [
            "Discord noise",
            "AI detection",
            "human approval",
            "execution",
          ],
        },
        {
          id: "ae-task-6-msg-2",
          channelId: "ae-general",
          userName: "Marcus Bell",
          timestamp: "2026-03-20T07:04:00.000Z",
          content:
            "Please keep it under 90 seconds or we'll crowd out the live board interaction.",
          highlights: ["under 90 seconds"],
        },
        {
          id: "ae-task-6-msg-3",
          channelId: "ae-product",
          userName: "Priya Rao",
          timestamp: "2026-03-20T07:16:00.000Z",
          content:
            "The trust angle matters: highlight source messages and explain why the AI created the task.",
          highlights: ["source messages", "why the AI created the task"],
        },
      ],
      timeline: [
        createTimelineEvent(
          "ae-task-6-event-1",
          "2026-03-20T07:18:00.000Z",
          "Task detected",
          "AI grouped story-structure requests into a narrative task.",
          "Altermind AI"
        ),
        createTimelineEvent(
          "ae-task-6-event-2",
          "2026-03-20T07:24:00.000Z",
          "Owner assigned",
          "Nora took ownership of the demo narrative.",
          "Nora Patel"
        ),
        createTimelineEvent(
          "ae-task-6-event-3",
          "2026-03-20T08:02:00.000Z",
          "Execution started",
          "Narrative draft is being condensed into a single demo path.",
          "Nora Patel"
        ),
      ],
      nextMoves: [],
      outputs: [
        {
          id: "ae-task-6-output-1",
          title: "Message Preview",
          kind: "message_preview",
          content:
            "Open with channel noise, show the AI-detected task, explain the approval checkpoint, then land on execution support and outputs.",
        },
        {
          id: "ae-task-6-output-2",
          title: "Checklist Preview",
          kind: "checklist",
          content:
            "1. Hook with Discord complexity. 2. Show grounded detection. 3. Explain approval gate. 4. Show next moves. 5. Close with completed work.",
        },
      ],
    }),
    createTask({
      id: "ae-task-7",
      boardId: "ai-encode-hackathon",
      title: "Generate volunteer rota for booth coverage",
      type: "task",
      status: "executed",
      priority: "medium",
      confidence: 0.73,
      assigneeId: "marcus",
      latestUpdate:
        "AI suggested turning repeated availability chatter into a structured rota.",
      executionStatus: "Coverage rota drafted and being confirmed with the team",
      aiReasoning:
        "Availability fragments are spread across several messages, but there is enough signal to structure them into an actionable rota.",
      whyItMatters:
        "Covering the booth consistently prevents demo interruptions and gives the team enough space to rehearse.",
      sourceChannelIds: ["ae-general", "ae-demo"],
      sourceMessages: [
        {
          id: "ae-task-7-msg-1",
          channelId: "ae-general",
          userName: "Marcus Bell",
          timestamp: "2026-03-20T07:10:00.000Z",
          content:
            "We still do not have a clean list of who can cover the booth during lunch and mentor review slots.",
          highlights: ["clean list of who can cover the booth"],
        },
        {
          id: "ae-task-7-msg-2",
          channelId: "ae-demo",
          userName: "Nora Patel",
          timestamp: "2026-03-20T07:14:00.000Z",
          content:
            "Please avoid everyone vanishing at the same time before the judges walk around.",
          highlights: ["avoid everyone vanishing at the same time"],
        },
      ],
      timeline: [
        createTimelineEvent(
          "ae-task-7-event-1",
          "2026-03-20T07:16:00.000Z",
          "Task detected",
          "AI created a coverage task from repeated logistics discussion.",
          "Altermind AI"
        ),
        createTimelineEvent(
          "ae-task-7-event-2",
          "2026-03-20T07:30:00.000Z",
          "Owner assigned",
          "Marcus took the ops task and started drafting coverage windows.",
          "Marcus Bell"
        ),
      ],
      nextMoves: [],
      outputs: [
        {
          id: "ae-task-7-output-1",
          title: "Meeting Note",
          kind: "meeting_note",
          content:
            "Coverage draft: Marcus 11:30-12:15, Nora 12:15-13:00, Isaac flexes around frontend fixes, Priya covers mentor questions.",
        },
      ],
    }),
    createTask({
      id: "ae-task-8",
      boardId: "ai-encode-hackathon",
      title: "Summarize mentor feedback into an action list",
      type: "idea",
      status: "executed",
      priority: "medium",
      confidence: 0.81,
      assigneeId: "priya",
      latestUpdate:
        "Mentor feedback was consolidated and circulated as a concise action digest.",
      aiReasoning:
        "Feedback was fragmented across channels, but several requests mapped cleanly into a single synthesis task.",
      whyItMatters:
        "Consolidating external feedback prevents the team from reacting to isolated comments instead of the main pattern.",
      sourceChannelIds: ["ae-general", "ae-product"],
      sourceMessages: [
        {
          id: "ae-task-8-msg-1",
          channelId: "ae-general",
          userName: "Priya Rao",
          timestamp: "2026-03-19T18:04:00.000Z",
          content:
            "Mentor notes are scattered between DM screenshots and thread replies. I'll pull the repeated themes into one list.",
          highlights: ["pull the repeated themes into one list"],
        },
        {
          id: "ae-task-8-msg-2",
          channelId: "ae-product",
          userName: "Nora Patel",
          timestamp: "2026-03-19T18:11:00.000Z",
          content:
            "Please tag anything related to trust, clarity, or overpromising on integrations so we can tighten the narrative.",
          highlights: ["trust, clarity, or overpromising on integrations"],
        },
      ],
      timeline: [
        createTimelineEvent(
          "ae-task-8-event-1",
          "2026-03-19T18:12:00.000Z",
          "Task detected",
          "AI grouped scattered mentor feedback into a synthesis task.",
          "Altermind AI"
        ),
        createTimelineEvent(
          "ae-task-8-event-2",
          "2026-03-19T18:26:00.000Z",
          "Owner assigned",
          "Priya consolidated the feedback into a shared digest.",
          "Priya Rao"
        ),
        createTimelineEvent(
          "ae-task-8-event-3",
          "2026-03-19T19:02:00.000Z",
          "Execution started",
          "Action digest posted back into the project channels.",
          "Priya Rao"
        ),
      ],
      nextMoves: [],
      outputs: [
        {
          id: "ae-task-8-output-1",
          title: "Meeting Note",
          kind: "meeting_note",
          content:
            "Mentor action digest: tighten the trust story, show less integration surface, and make approval gating explicit in the demo.",
        },
      ],
    }),
    createTask({
      id: "ae-task-9",
      boardId: "ai-encode-hackathon",
      title: "Lock the final deck order for rehearsal",
      type: "deadline",
      status: "executed",
      priority: "high",
      confidence: 0.88,
      assigneeId: "nora",
      latestUpdate:
        "Deck sequence is now fixed around the product story and demo flow.",
      aiReasoning:
        "The team repeatedly referenced uncertainty around slide order, which made this a clear coordination task.",
      whyItMatters:
        "A locked deck order stabilizes rehearsal timing and prevents narrative drift between presenters.",
      sourceChannelIds: ["ae-demo", "ae-general"],
      sourceMessages: [
        {
          id: "ae-task-9-msg-1",
          channelId: "ae-demo",
          userName: "Nora Patel",
          timestamp: "2026-03-19T20:02:00.000Z",
          content:
            "We keep changing slide order whenever someone updates the product copy. Let's lock it tonight before rehearsal.",
          highlights: ["Let's lock it tonight before rehearsal"],
        },
        {
          id: "ae-task-9-msg-2",
          channelId: "ae-general",
          userName: "Marcus Bell",
          timestamp: "2026-03-19T20:12:00.000Z",
          content:
            "Please freeze the narrative sequence so I can stop editing the speaker notes on moving targets.",
          highlights: ["freeze the narrative sequence"],
        },
      ],
      timeline: [
        createTimelineEvent(
          "ae-task-9-event-1",
          "2026-03-19T20:13:00.000Z",
          "Task detected",
          "AI created a deck-order task from repeated coordination friction.",
          "Altermind AI"
        ),
        createTimelineEvent(
          "ae-task-9-event-2",
          "2026-03-19T20:42:00.000Z",
          "Execution started",
          "Deck order was locked and shared back to the team.",
          "Nora Patel"
        ),
      ],
      nextMoves: [],
      outputs: [
        {
          id: "ae-task-9-output-1",
          title: "Checklist Preview",
          kind: "checklist",
          content:
            "1. Problem slide. 2. Discord signal. 3. AI-detected work. 4. Approval gate. 5. Execution support. 6. Impact close.",
        },
      ],
    }),
    createTask({
      id: "ae-task-10",
      boardId: "ai-encode-hackathon",
      title: "Investigate conflicting API expectations for persona memory",
      type: "bug",
      status: "waiting_approval",
      priority: "medium",
      confidence: 0.74,
      latestUpdate:
        "AI found repeated references to inconsistent memory behavior across backend discussion.",
      aiReasoning:
        "The task is still exploratory, but there is enough repeated evidence to surface it as a bounded technical investigation.",
      whyItMatters:
        "Unclear memory behavior could undermine the credibility of AI reasoning if the team discusses it during Q&A.",
      sourceChannelIds: ["ae-backend", "ae-general"],
      sourceMessages: [
        {
          id: "ae-task-10-msg-1",
          channelId: "ae-backend",
          userName: "Priya Rao",
          timestamp: "2026-03-20T09:20:00.000Z",
          content:
            "I'm seeing persona memory behave differently between the local branch and the hosted demo route.",
          highlights: [
            "behave differently between the local branch and the hosted demo route",
          ],
        },
        {
          id: "ae-task-10-msg-2",
          channelId: "ae-general",
          userName: "Marcus Bell",
          timestamp: "2026-03-20T09:29:00.000Z",
          content:
            "If that comes up in Q&A we need a clean answer, even if the feature is not in the main walkthrough.",
          highlights: ["we need a clean answer"],
        },
      ],
      timeline: [
        createTimelineEvent(
          "ae-task-10-event-1",
          "2026-03-20T09:31:00.000Z",
          "Bug detected",
          "AI surfaced a possible backend inconsistency for triage.",
          "Altermind AI"
        ),
      ],
      nextMoves: [],
      outputs: [
        {
          id: "ae-task-10-output-1",
          title: "Meeting Note",
          kind: "meeting_note",
          content:
            "Open question: does persona memory differ by environment, or are the observed responses caused by different prompts?",
        },
      ],
    }),
  ],
  context: {
    projectOverview:
      "Altermind is a hackathon product exploring how AI can turn Discord project chatter into grounded, approval-aware work items for fast-moving student teams.",
    contextSummary: null,
    contextSummaryUpdatedAt: null,
    goals: [
      {
        id: "ae-goal-1",
        title:
          "Deliver a polished board experience with traceable AI-detected work",
        dueDate: "2026-03-20",
        priority: "critical",
      },
      {
        id: "ae-goal-2",
        title: "Show human approval checkpoints before execution begins",
        dueDate: "2026-03-20",
        priority: "high",
      },
      {
        id: "ae-goal-3",
        title: "Prepare a 90-second demo narrative for judging",
        dueDate: "2026-03-20",
        priority: "high",
      },
    ],
    teamRoles: [
      {
        id: "nora",
        name: "Nora Patel",
        role: "Product Lead",
        avatarFallback: "NP",
        focus: "Demo narrative and scope decisions",
      },
      {
        id: "isaac",
        name: "Isaac Chen",
        role: "Frontend Engineer",
        avatarFallback: "IC",
        focus: "Dashboard UI and polish",
      },
      {
        id: "priya",
        name: "Priya Rao",
        role: "ML Engineer",
        avatarFallback: "PR",
        focus: "Detection quality and reasoning traces",
      },
      {
        id: "marcus",
        name: "Marcus Bell",
        role: "Ops Coordinator",
        avatarFallback: "MB",
        focus: "Deadlines, sponsor updates, and logistics",
      },
    ],
    channelRoles: [
      {
        channelId: "ae-general",
        purpose: "Cross-team decisions and coordination",
      },
      {
        channelId: "ae-product",
        purpose: "Scope, priorities, and judging alignment",
      },
      {
        channelId: "ae-frontend",
        purpose: "Board UI, interactions, and polish",
      },
      {
        channelId: "ae-backend",
        purpose: "Inference and workflow reliability issues",
      },
      {
        channelId: "ae-demo",
        purpose: "Run-of-show, rehearsal, and storytelling",
      },
    ],
    detectionPreferences: {
      task: true,
      bug: true,
      deadline: true,
      decision: true,
      idea: true,
    },
    aiBehavior: {
      sensitivity: "Balanced",
      autoGroupRelatedDiscussion: true,
      suggestActionsAutomatically: true,
    },
  },
});

boards.push({
  id: "seg-group-project",
  name: "SEG Group Project",
  subtitle:
    "Module delivery board covering engineering coordination, supervisor inputs, and sprint deadlines.",
  serverIcon: "SG",
  category: "University",
  lastSyncedAt: "2026-03-20T09:45:00.000Z",
  aiSummary:
    "Surfaces academic delivery work from sprint chat, supervisor feedback, and standup blockers.",
  lastMessageAt: "2026-03-18T16:20:00.000Z",
  channels: [
    {
      id: "seg-general",
      name: "general",
      purpose: "Sprint updates and coordination",
      linkedMessageCount: 132,
      isSelected: true,
    },
    {
      id: "seg-frontend",
      name: "frontend",
      purpose: "UI implementation and review feedback",
      linkedMessageCount: 117,
      isSelected: true,
    },
    {
      id: "seg-backend",
      name: "backend",
      purpose: "API planning and reliability",
      linkedMessageCount: 108,
      isSelected: true,
    },
    {
      id: "seg-supervisor",
      name: "supervisor-notes",
      purpose: "Feedback and academic checkpoints",
      linkedMessageCount: 41,
      isSelected: true,
    },
    {
      id: "seg-standups",
      name: "standups",
      purpose: "Daily status and blockers",
      linkedMessageCount: 76,
      isSelected: false,
    },
  ],
  members: [
    {
      id: "aarav",
      name: "Aarav Mehta",
      role: "Team Lead",
      avatarFallback: "AM",
      focus: "Planning and supervisor alignment",
    },
    {
      id: "zoe",
      name: "Zoe Kim",
      role: "Frontend Developer",
      avatarFallback: "ZK",
      focus: "UI implementation",
    },
    {
      id: "harry",
      name: "Harry Lewis",
      role: "Backend Developer",
      avatarFallback: "HL",
      focus: "API delivery",
    },
  ],
  tasks: [
    createTask({
      id: "seg-task-1",
      boardId: "seg-group-project",
      title: "Resolve mismatch between supervisor feedback and sprint scope",
      type: "decision",
      status: "waiting_approval",
      priority: "high",
      confidence: 0.88,
      latestUpdate:
        "AI grouped a scope conflict between team plans and supervisor expectations.",
      aiReasoning:
        "Supervisor feedback requests additional evaluation detail, while the sprint plan assumes implementation-only focus.",
      whyItMatters:
        "The team risks delivering the wrong thing if the academic expectations are not reflected in the sprint scope.",
      sourceChannelIds: ["seg-supervisor", "seg-general"],
      sourceMessages: [
        {
          id: "seg-task-1-msg-1",
          channelId: "seg-supervisor",
          userName: "Dr. Singh",
          timestamp: "2026-03-19T14:10:00.000Z",
          content:
            "Please make sure the report explicitly compares design alternatives rather than only describing the final implementation.",
          highlights: ["compares design alternatives"],
        },
        {
          id: "seg-task-1-msg-2",
          channelId: "seg-general",
          userName: "Aarav Mehta",
          timestamp: "2026-03-19T14:18:00.000Z",
          content:
            "Our current sprint board has zero time allocated to evaluation writing, so we need to decide whether scope changes now.",
          highlights: ["zero time allocated to evaluation writing"],
        },
      ],
      timeline: [
        createTimelineEvent(
          "seg-task-1-event-1",
          "2026-03-19T14:20:00.000Z",
          "Task detected",
          "AI identified a scope mismatch from feedback and planning messages.",
          "Altermind AI"
        ),
      ],
      nextMoves: [],
      outputs: [
        {
          id: "seg-task-1-output-1",
          title: "Checklist Preview",
          kind: "checklist",
          content:
            "1. Clarify report expectations. 2. Adjust sprint scope. 3. Assign evaluation writing owner.",
        },
      ],
    }),
    createTask({
      id: "seg-task-2",
      boardId: "seg-group-project",
      title: "Triage broken mobile layout on the progress page",
      type: "bug",
      status: "executed",
      priority: "high",
      confidence: 0.84,
      assigneeId: "zoe",
      latestUpdate:
        "Frontend discussion has enough detail to fix the responsive overflow issue.",
      aiReasoning:
        "The issue is well described and repeated, making it ready for immediate execution.",
      whyItMatters:
        "The progress page is shown in weekly meetings, and a broken mobile view damages perceived quality.",
      sourceChannelIds: ["seg-frontend", "seg-standups"],
      sourceMessages: [
        {
          id: "seg-task-2-msg-1",
          channelId: "seg-frontend",
          userName: "Zoe Kim",
          timestamp: "2026-03-20T08:32:00.000Z",
          content:
            "The progress cards overflow on smaller screens because the stats row refuses to wrap.",
          highlights: ["overflow on smaller screens", "refuses to wrap"],
        },
        {
          id: "seg-task-2-msg-2",
          channelId: "seg-standups",
          userName: "Harry Lewis",
          timestamp: "2026-03-20T08:39:00.000Z",
          content:
            "I checked on my phone and the CTA disappears below the fold without horizontal scroll.",
          highlights: ["CTA disappears below the fold"],
        },
      ],
      timeline: [
        createTimelineEvent(
          "seg-task-2-event-1",
          "2026-03-20T08:41:00.000Z",
          "Bug detected",
          "AI consolidated multiple reports into a single responsive fix task.",
          "Altermind AI"
        ),
      ],
      nextMoves: [],
      outputs: [],
    }),
    createTask({
      id: "seg-task-3",
      boardId: "seg-group-project",
      title: "Prepare weekly supervisor recap message",
      type: "task",
      status: "executed",
      priority: "medium",
      confidence: 0.75,
      assigneeId: "aarav",
      latestUpdate:
        "A summary draft is being compiled from standups and completed items.",
      executionStatus: "Weekly recap draft prepared and waiting for final edits",
      aiReasoning:
        "The team repeatedly references sending a recap but has not centralized the relevant details.",
      whyItMatters:
        "A clear recap reduces back-and-forth with the supervisor and keeps the project narrative coherent.",
      sourceChannelIds: ["seg-general", "seg-supervisor"],
      sourceMessages: [
        {
          id: "seg-task-3-msg-1",
          channelId: "seg-general",
          userName: "Aarav Mehta",
          timestamp: "2026-03-20T07:12:00.000Z",
          content:
            "I still need to send Dr. Singh a concise update covering what changed this week and what is still blocked.",
          highlights: ["concise update", "what is still blocked"],
        },
      ],
      timeline: [
        createTimelineEvent(
          "seg-task-3-event-1",
          "2026-03-20T07:18:00.000Z",
          "Task detected",
          "AI suggested packaging the recap as a single execution task.",
          "Altermind AI"
        ),
      ],
      nextMoves: [],
      outputs: [
        {
          id: "seg-task-3-output-1",
          title: "Message Preview",
          kind: "message_preview",
          content:
            "This week we stabilized the frontend review flow, identified a mobile layout bug, and need a decision on report evaluation scope.",
        },
      ],
    }),
    createTask({
      id: "seg-task-4",
      boardId: "seg-group-project",
      title: "Capture dataset citation deadline for the report appendix",
      type: "deadline",
      status: "waiting_approval",
      priority: "medium",
      confidence: 0.79,
      latestUpdate:
        "AI found a deadline mention that has not been translated into owned work.",
      aiReasoning:
        "A report appendix deadline was referenced without any follow-up task or owner.",
      whyItMatters:
        "Missing the citation deadline could create avoidable report quality issues close to submission.",
      sourceChannelIds: ["seg-supervisor", "seg-general"],
      sourceMessages: [
        {
          id: "seg-task-4-msg-1",
          channelId: "seg-supervisor",
          userName: "Dr. Singh",
          timestamp: "2026-03-18T10:07:00.000Z",
          content:
            "Please have the dataset citation appendix drafted by Friday so I can review it before the final report submission.",
          highlights: ["drafted by Friday"],
        },
      ],
      timeline: [
        createTimelineEvent(
          "seg-task-4-event-1",
          "2026-03-18T10:11:00.000Z",
          "Task detected",
          "AI converted an academic deadline mention into trackable work.",
          "Altermind AI"
        ),
      ],
      nextMoves: [],
      outputs: [],
    }),
    createTask({
      id: "seg-task-5",
      boardId: "seg-group-project",
      title: "Complete API error logging pass",
      type: "task",
      status: "executed",
      priority: "medium",
      confidence: 0.8,
      assigneeId: "harry",
      latestUpdate:
        "Logging gaps were closed and verified during integration testing.",
      aiReasoning:
        "The work was repeatedly described as necessary for debugging but had already moved through execution quickly.",
      whyItMatters:
        "Improved logs reduce debugging time during the busiest part of coursework delivery.",
      sourceChannelIds: ["seg-backend"],
      sourceMessages: [
        {
          id: "seg-task-5-msg-1",
          channelId: "seg-backend",
          userName: "Harry Lewis",
          timestamp: "2026-03-18T18:42:00.000Z",
          content:
            "I've added structured error logging around the submission handler and confirmed the missing cases are covered.",
          highlights: ["structured error logging"],
        },
      ],
      timeline: [
        createTimelineEvent(
          "seg-task-5-event-1",
          "2026-03-18T18:44:00.000Z",
          "Execution started",
          "API logging improvements landed and were marked done.",
          "Harry Lewis"
        ),
      ],
      nextMoves: [],
      outputs: [],
    }),
    createTask({
      id: "seg-task-6",
      boardId: "seg-group-project",
      title: "Collect open questions from standup into one owner list",
      type: "idea",
      status: "waiting_approval",
      priority: "low",
      confidence: 0.68,
      latestUpdate:
        "Repeated loose ends in standup were grouped into a lightweight follow-up item.",
      aiReasoning:
        "Several unresolved questions are still floating without owners, but they are not urgent enough to auto-escalate.",
      whyItMatters:
        "Lightweight ownership keeps low-level issues from turning into late sprint blockers.",
      sourceChannelIds: ["seg-standups"],
      sourceMessages: [
        {
          id: "seg-task-6-msg-1",
          channelId: "seg-standups",
          userName: "Aarav Mehta",
          timestamp: "2026-03-20T08:04:00.000Z",
          content:
            "We left the standup with three open questions and nobody explicitly owning them.",
          highlights: ["nobody explicitly owning them"],
        },
      ],
      timeline: [
        createTimelineEvent(
          "seg-task-6-event-1",
          "2026-03-20T08:06:00.000Z",
          "Task detected",
          "AI created a lightweight owner-assignment task from standup notes.",
          "Altermind AI"
        ),
      ],
      nextMoves: [],
      outputs: [],
    }),
  ],
  context: {
    projectOverview:
      "Student engineering project focused on shipping a working system while still meeting supervisor expectations for evaluation and documentation quality.",
    contextSummary: null,
    contextSummaryUpdatedAt: null,
    goals: [
      {
        id: "seg-goal-1",
        title: "Keep sprint delivery aligned with supervisor feedback",
        dueDate: "2026-03-24",
        priority: "high",
      },
      {
        id: "seg-goal-2",
        title: "Resolve responsive UI issues before the weekly review",
        dueDate: "2026-03-22",
        priority: "high",
      },
    ],
    teamRoles: [
      {
        id: "aarav",
        name: "Aarav Mehta",
        role: "Team Lead",
        avatarFallback: "AM",
        focus: "Planning and supervisor alignment",
      },
      {
        id: "zoe",
        name: "Zoe Kim",
        role: "Frontend Developer",
        avatarFallback: "ZK",
        focus: "UI implementation",
      },
      {
        id: "harry",
        name: "Harry Lewis",
        role: "Backend Developer",
        avatarFallback: "HL",
        focus: "API delivery",
      },
    ],
    channelRoles: [
      {
        channelId: "seg-general",
        purpose: "General planning and sprint status",
      },
      {
        channelId: "seg-frontend",
        purpose: "Frontend implementation details",
      },
      {
        channelId: "seg-backend",
        purpose: "API work and reliability fixes",
      },
      {
        channelId: "seg-supervisor",
        purpose: "Feedback and academic requirements",
      },
    ],
    detectionPreferences: {
      task: true,
      bug: true,
      deadline: true,
      decision: true,
      idea: false,
    },
    aiBehavior: {
      sensitivity: "Balanced",
      autoGroupRelatedDiscussion: true,
      suggestActionsAutomatically: true,
    },
  },
});

boards.push({
  id: "data-science-coursework",
  name: "Data Science Coursework",
  subtitle:
    "Analysis workspace for experiment planning, report deadlines, and model-evaluation coordination.",
  serverIcon: "DS",
  category: "Coursework",
  lastSyncedAt: "2026-03-20T08:58:00.000Z",
  aiSummary:
    "Turns experiment discussion and report deadlines into approval-aware coursework workstreams.",
  lastMessageAt: "2026-03-10T12:15:00.000Z",
  channels: [
    {
      id: "ds-general",
      name: "general",
      purpose: "Course coordination and pacing",
      linkedMessageCount: 101,
      isSelected: true,
    },
    {
      id: "ds-analysis",
      name: "analysis",
      purpose: "Experiment outputs and interpretation",
      linkedMessageCount: 136,
      isSelected: true,
    },
    {
      id: "ds-report",
      name: "report-writing",
      purpose: "Write-up planning and section ownership",
      linkedMessageCount: 95,
      isSelected: true,
    },
    {
      id: "ds-deadlines",
      name: "deadlines",
      purpose: "Submission checkpoints and reminders",
      linkedMessageCount: 32,
      isSelected: true,
    },
  ],
  members: [
    {
      id: "maya",
      name: "Maya Johnson",
      role: "Analysis Lead",
      avatarFallback: "MJ",
      focus: "Experiment interpretation",
    },
    {
      id: "leo",
      name: "Leo Martins",
      role: "Report Owner",
      avatarFallback: "LM",
      focus: "Writing and final submission",
    },
    {
      id: "sana",
      name: "Sana Ahmed",
      role: "ML Engineer",
      avatarFallback: "SA",
      focus: "Model tuning",
    },
  ],
  tasks: [
    createTask({
      id: "ds-task-1",
      boardId: "data-science-coursework",
      title: "Turn evaluation comments into a writing checklist",
      type: "task",
      status: "executed",
      priority: "high",
      confidence: 0.87,
      assigneeId: "leo",
      latestUpdate: "Review comments have converged into a stable writing pass.",
      aiReasoning:
        "The report-writing channel contains enough repeated comments to generate a structured checklist.",
      whyItMatters:
        "The team can accelerate the write-up if reviewer comments are converted into actionable items instead of remaining in raw chat form.",
      sourceChannelIds: ["ds-report", "ds-general"],
      sourceMessages: [
        {
          id: "ds-task-1-msg-1",
          channelId: "ds-report",
          userName: "Leo Martins",
          timestamp: "2026-03-19T17:40:00.000Z",
          content:
            "The comments keep repeating the need for clearer limitations, dataset justification, and stronger metric explanations.",
          highlights: [
            "clearer limitations",
            "dataset justification",
            "stronger metric explanations",
          ],
        },
      ],
      timeline: [
        createTimelineEvent(
          "ds-task-1-event-1",
          "2026-03-19T17:44:00.000Z",
          "Task detected",
          "AI bundled writing comments into a structured follow-up task.",
          "Altermind AI"
        ),
      ],
      nextMoves: [],
      outputs: [
        {
          id: "ds-task-1-output-1",
          title: "Checklist Preview",
          kind: "checklist",
          content:
            "1. Clarify limitations. 2. Justify dataset choice. 3. Expand metric rationale. 4. Add experiment summary table.",
        },
      ],
    }),
    createTask({
      id: "ds-task-2",
      boardId: "data-science-coursework",
      title: "Approve final experiment set before overnight runs",
      type: "decision",
      status: "waiting_approval",
      priority: "high",
      confidence: 0.9,
      latestUpdate:
        "AI identified repeated hesitation about which experiments still need to run.",
      aiReasoning:
        "The team is discussing three candidate experiment sets but has not committed to one, despite the deadline pressure.",
      whyItMatters:
        "Approval is needed now to avoid wasting compute time on experiments that will not make the report.",
      sourceChannelIds: ["ds-analysis", "ds-deadlines"],
      sourceMessages: [
        {
          id: "ds-task-2-msg-1",
          channelId: "ds-analysis",
          userName: "Sana Ahmed",
          timestamp: "2026-03-20T06:48:00.000Z",
          content:
            "I can run either the ablation set or the extra baseline tonight, but not both before the deadline.",
          highlights: ["either the ablation set or the extra baseline tonight"],
        },
        {
          id: "ds-task-2-msg-2",
          channelId: "ds-deadlines",
          userName: "Maya Johnson",
          timestamp: "2026-03-20T06:55:00.000Z",
          content:
            "We should decide by 8am or the overnight window is gone and the report stays under-evidenced.",
          highlights: ["decide by 8am"],
        },
      ],
      timeline: [
        createTimelineEvent(
          "ds-task-2-event-1",
          "2026-03-20T06:57:00.000Z",
          "Approval requested",
          "AI escalated experiment ambiguity into a decision checkpoint.",
          "Altermind AI"
        ),
      ],
      nextMoves: [],
      outputs: [],
    }),
    createTask({
      id: "ds-task-3",
      boardId: "data-science-coursework",
      title: "Draft submission-day runbook for packaging files",
      type: "deadline",
      status: "waiting_approval",
      priority: "medium",
      confidence: 0.76,
      latestUpdate:
        "Deadline reminders imply a packaging task but nobody has formalized it yet.",
      aiReasoning:
        "The team references file-format requirements and upload windows, but there is no explicit runbook task.",
      whyItMatters: "A packaging runbook reduces last-minute submission errors.",
      sourceChannelIds: ["ds-deadlines", "ds-report"],
      sourceMessages: [
        {
          id: "ds-task-3-msg-1",
          channelId: "ds-deadlines",
          userName: "Leo Martins",
          timestamp: "2026-03-20T07:12:00.000Z",
          content:
            "Can someone sanity-check the exact upload format? I do not want to discover naming issues ten minutes before submission.",
          highlights: ["exact upload format", "naming issues"],
        },
      ],
      timeline: [
        createTimelineEvent(
          "ds-task-3-event-1",
          "2026-03-20T07:14:00.000Z",
          "Task detected",
          "AI turned deadline reminders into a packaging workflow task.",
          "Altermind AI"
        ),
      ],
      nextMoves: [],
      outputs: [],
    }),
    createTask({
      id: "ds-task-4",
      boardId: "data-science-coursework",
      title: "Summarize drift in the validation metrics",
      type: "bug",
      status: "executed",
      priority: "medium",
      confidence: 0.72,
      assigneeId: "maya",
      latestUpdate:
        "Metric drift is being documented before the next modeling pass.",
      executionStatus: "Notes in progress for the validation-metrics summary",
      aiReasoning:
        "The issue needs interpretation more than a direct code fix, but the discussion has enough evidence to start a structured summary.",
      whyItMatters:
        "Explaining metric drift keeps the report credible and helps the team justify the chosen model.",
      sourceChannelIds: ["ds-analysis"],
      sourceMessages: [
        {
          id: "ds-task-4-msg-1",
          channelId: "ds-analysis",
          userName: "Maya Johnson",
          timestamp: "2026-03-20T08:05:00.000Z",
          content:
            "Validation accuracy improved but calibration got worse, so I need a clean explanation before we write the model discussion.",
          highlights: ["calibration got worse", "clean explanation"],
        },
      ],
      timeline: [
        createTimelineEvent(
          "ds-task-4-event-1",
          "2026-03-20T08:08:00.000Z",
          "Execution started",
          "Metric drift summary is being assembled for the report narrative.",
          "Maya Johnson"
        ),
      ],
      nextMoves: [],
      outputs: [],
    }),
    createTask({
      id: "ds-task-5",
      boardId: "data-science-coursework",
      title: "Complete appendix figure captions",
      type: "task",
      status: "executed",
      priority: "low",
      confidence: 0.78,
      assigneeId: "leo",
      latestUpdate:
        "Appendix caption pass is done and merged into the report draft.",
      aiReasoning:
        "This was a small but necessary writing task extracted from repeated editing notes.",
      whyItMatters:
        "Clean figure captions make the appendix readable under time pressure.",
      sourceChannelIds: ["ds-report"],
      sourceMessages: [
        {
          id: "ds-task-5-msg-1",
          channelId: "ds-report",
          userName: "Leo Martins",
          timestamp: "2026-03-19T15:02:00.000Z",
          content:
            "I've finished the appendix captions and aligned them with the figure numbering in the main text.",
          highlights: ["finished the appendix captions"],
        },
      ],
      timeline: [
        createTimelineEvent(
          "ds-task-5-event-1",
          "2026-03-19T15:05:00.000Z",
          "Execution started",
          "Appendix caption pass closed successfully.",
          "Leo Martins"
        ),
      ],
      nextMoves: [],
      outputs: [],
    }),
  ],
  context: {
    projectOverview:
      "Coursework server coordinating experiments, report writing, and deadline-sensitive packaging for a data science submission.",
    contextSummary: null,
    contextSummaryUpdatedAt: null,
    goals: [
      {
        id: "ds-goal-1",
        title: "Finalize experiment choices before overnight compute window",
        dueDate: "2026-03-20",
        priority: "critical",
      },
      {
        id: "ds-goal-2",
        title: "Submit a polished report package without formatting errors",
        dueDate: "2026-03-23",
        priority: "high",
      },
    ],
    teamRoles: [
      {
        id: "maya",
        name: "Maya Johnson",
        role: "Analysis Lead",
        avatarFallback: "MJ",
        focus: "Experiment interpretation",
      },
      {
        id: "leo",
        name: "Leo Martins",
        role: "Report Owner",
        avatarFallback: "LM",
        focus: "Writing and final submission",
      },
      {
        id: "sana",
        name: "Sana Ahmed",
        role: "ML Engineer",
        avatarFallback: "SA",
        focus: "Model tuning",
      },
    ],
    channelRoles: [
      {
        channelId: "ds-general",
        purpose: "Coordination and status updates",
      },
      {
        channelId: "ds-analysis",
        purpose: "Experiment review and interpretation",
      },
      {
        channelId: "ds-report",
        purpose: "Writing, editing, and section ownership",
      },
      {
        channelId: "ds-deadlines",
        purpose: "Submission windows and reminders",
      },
    ],
    detectionPreferences: {
      task: true,
      bug: true,
      deadline: true,
      decision: true,
      idea: false,
    },
    aiBehavior: {
      sensitivity: "High",
      autoGroupRelatedDiscussion: true,
      suggestActionsAutomatically: true,
    },
  },
});

export const getBoards = () => boards;

export const getBoardById = (boardId: string) =>
  boards.find((board) => board.id === boardId);

export const isBoardActive = (board: Board) =>
  Date.now() - new Date(board.lastMessageAt).getTime() <= 1000 * 60 * 60 * 24 * 7;

export const getBoardStats = (board: Board): BoardStats =>
  board.tasks.reduce<BoardStats>(
    (accumulator, task) => {
      accumulator.totalTasks += 1;
      accumulator.aiSuggestionsPending += task.nextMoves.length;

      switch (task.status) {
        case "waiting_approval":
          accumulator.waitingApproval += 1;
          accumulator.waitingForApproval += 1;
          break;
        case "executed":
          accumulator.executed += 1;
          break;
        case "dismissed":
          accumulator.dismissed += 1;
          break;
      }

      return accumulator;
    },
    {
      totalTasks: 0,
      waitingApproval: 0,
      executed: 0,
      dismissed: 0,
      waitingForApproval: 0,
      aiSuggestionsPending: 0,
    }
  );

export const getTasksByStatus = (board: Board) =>
  taskStatusOrder.reduce<Record<TaskStatus, Task[]>>(
    (accumulator, status) => {
      accumulator[status] = board.tasks.filter((task) => task.status === status);
      return accumulator;
    },
    {
      waiting_approval: [],
      executed: [],
      dismissed: [],
    }
  );

export const getSelectedChannels = (board: Board) =>board.channels.filter((channel) => channel.isSelected);

export const getTeamMember = (board: Board, memberId?: string) =>
  board.members.find((member) => member.id === memberId);

export const hasWaitingApproval = (board: Board) =>
  getBoardStats(board).waitingForApproval > 0;

export const hasInExecution = (board: Board) =>
  getBoardStats(board).executed > 0;

export const getTaskTypeCount = (
  board: Board,
  taskType: TaskType,
  taskPriority?: Priority
) =>
  board.tasks.filter(
    (task) =>
      task.type === taskType &&
      (taskPriority ? task.priority === taskPriority : true)
  ).length;



















