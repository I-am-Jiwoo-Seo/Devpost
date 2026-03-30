import { z } from "zod";

import { googleConnectionStatusSchema } from "@/lib/google/schemas";
import { permissionIdSchema } from "@/lib/permissions/permissions";
import { permissionStatusResultSchema } from "@/lib/permissions/policy";

const trimmedString = z.string().transform((value) => value.trim());

const nullableTrimmedString = z
  .union([z.string(), z.null()])
  .transform((value) => {
    if (typeof value !== "string") {
      return null;
    }

    const trimmed = value.trim();
    return trimmed.length ? trimmed : null;
  });

const optionalTrimmedString = z
  .union([z.string(), z.null(), z.undefined()])
  .transform((value) => {
    if (typeof value !== "string") {
      return null;
    }

    const trimmed = value.trim();
    return trimmed.length ? trimmed : null;
  });

const stringList = z
  .array(z.string())
  .transform((values) =>
    Array.from(
      new Set(
        values
          .map((value) => value.trim())
          .filter(Boolean)
      )
    )
  );

export const meetingIntentSchema = z.enum([
  "schedule_meeting",
  "no_action",
  "needs_clarification",
]);

export const meetingAttendeeSchema = z
  .object({
    displayName: trimmedString,
    slackUserId: nullableTrimmedString,
    email: nullableTrimmedString,
    source: z.enum(["slack", "inferred", "workspace-default"]),
  })
  .strict();

export const meetingProposedTimeSchema = z
  .object({
    naturalLanguage: nullableTrimmedString,
    isoStart: nullableTrimmedString,
    isoEnd: nullableTrimmedString,
    timezone: nullableTrimmedString,
    source: z.enum(["explicit", "inferred", "missing"]),
  })
  .strict();

export const meetingSourceMessageRefSchema = z
  .object({
    messageId: trimmedString,
    channelName: trimmedString,
    authorDisplayName: trimmedString,
    excerpt: trimmedString,
    timestamp: trimmedString,
  })
  .strict();

export const meetingPlanSchema = z
  .object({
    intent: meetingIntentSchema,
    confidence: z.number().min(0).max(1),
    title: trimmedString,
    summary: trimmedString,
    rationale: trimmedString,
    attendees: z.array(meetingAttendeeSchema),
    proposedTime: meetingProposedTimeSchema,
    agendaItems: stringList,
    actionItems: stringList,
    requiredPermissions: stringList,
    status: z.literal("draft"),
    sourceMessages: z.array(meetingSourceMessageRefSchema),
    missingInformation: stringList,
  })
  .strict();

export const meetingContextMessageSchema = z
  .object({
    id: trimmedString,
    channelId: trimmedString,
    channelName: trimmedString,
    authorDisplayName: trimmedString,
    slackUserId: optionalTrimmedString.optional(),
    content: trimmedString,
    timestamp: trimmedString,
    createdAt: trimmedString,
    externalMessageId: optionalTrimmedString.optional(),
    threadId: optionalTrimmedString.optional(),
  })
  .strict();

export const meetingContextSourceSchema = z.enum(["workspace", "fixture", "inline"]);

export const meetingContextSchema = z
  .object({
    source: meetingContextSourceSchema,
    workspaceId: optionalTrimmedString.optional(),
    fixtureId: optionalTrimmedString.optional(),
    channelId: optionalTrimmedString.optional(),
    threadId: optionalTrimmedString.optional(),
    channelNames: stringList,
    messageCount: z.number().int().nonnegative(),
    messages: z.array(meetingContextMessageSchema),
  })
  .strict();

export const meetingPlanRequestSchema = z
  .object({
    runId: z.string().trim().optional(),
    demoScenarioId: z
      .enum([
        "happy_path",
        "clarification_case",
        "permission_blocked",
        "partial_success_case",
      ])
      .optional(),
    workspaceId: z.string().trim().optional(),
    messageIds: z.array(z.string().trim()).optional(),
    channelId: z.string().trim().optional(),
    threadId: z.string().trim().optional(),
    limit: z.number().int().min(1).max(80).optional(),
    returnTo: z.string().trim().optional(),
    fixtureId: z
      .enum(["obvious_meeting_request", "needs_clarification", "no_action"])
      .optional(),
    messages: z.array(meetingContextMessageSchema).optional(),
  })
  .strict()
  .superRefine((value, context) => {
    if (!value.workspaceId && !value.fixtureId && !value.messages?.length) {
      context.addIssue({
        code: "custom",
        message: "Provide workspaceId, fixtureId, or a normalized messages array.",
      });
    }
  });

export const meetingPlanResponseSchema = z
  .object({
    runId: z.string(),
    durationMs: z.number().int().nonnegative(),
    demo: z
      .object({
        enabled: z.boolean(),
        scenarioId: z.string().nullable(),
        label: z.string().nullable(),
        simulated: z.boolean(),
        note: z.string().nullable(),
      })
      .strict(),
    context: meetingContextSchema.omit({ messages: true }),
    plan: meetingPlanSchema,
    permissionStatus: permissionStatusResultSchema,
    googleStatus: googleConnectionStatusSchema,
    nextActions: z.array(
      z
        .object({
          toolName: z.string(),
          label: z.string(),
          description: z.string(),
          mocked: z.boolean(),
          requiredPermissions: z.array(permissionIdSchema),
          grantedPermissions: z.array(permissionIdSchema),
          missingPermissions: z.array(permissionIdSchema),
          requiredGoogleScopes: z.array(z.string()),
          grantedGoogleScopes: z.array(z.string()),
          missingGoogleScopes: z.array(z.string()),
          status: z.enum([
            "available",
            "blocked_permission",
            "blocked_google_configuration",
            "blocked_google_connection",
            "blocked_google_token",
            "blocked_google_scope",
            "not_required",
          ]),
          blockedReasons: z.array(z.string()),
        })
        .strict()
    ),
  })
  .strict();

export const meetingPlanJsonSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    intent: {
      type: "string",
      enum: ["schedule_meeting", "no_action", "needs_clarification"],
    },
    confidence: { type: "number" },
    title: { type: "string" },
    summary: { type: "string" },
    rationale: { type: "string" },
    attendees: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          displayName: { type: "string" },
          slackUserId: { type: ["string", "null"] },
          email: { type: ["string", "null"] },
          source: {
            type: "string",
            enum: ["slack", "inferred", "workspace-default"],
          },
        },
        required: ["displayName", "slackUserId", "email", "source"],
      },
    },
    proposedTime: {
      type: "object",
      additionalProperties: false,
      properties: {
        naturalLanguage: { type: ["string", "null"] },
        isoStart: { type: ["string", "null"] },
        isoEnd: { type: ["string", "null"] },
        timezone: { type: ["string", "null"] },
        source: {
          type: "string",
          enum: ["explicit", "inferred", "missing"],
        },
      },
      required: ["naturalLanguage", "isoStart", "isoEnd", "timezone", "source"],
    },
    agendaItems: {
      type: "array",
      items: { type: "string" },
    },
    actionItems: {
      type: "array",
      items: { type: "string" },
    },
    requiredPermissions: {
      type: "array",
      items: { type: "string" },
    },
    status: {
      type: "string",
      enum: ["draft"],
    },
    sourceMessages: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        properties: {
          messageId: { type: "string" },
          channelName: { type: "string" },
          authorDisplayName: { type: "string" },
          excerpt: { type: "string" },
          timestamp: { type: "string" },
        },
        required: [
          "messageId",
          "channelName",
          "authorDisplayName",
          "excerpt",
          "timestamp",
        ],
      },
    },
    missingInformation: {
      type: "array",
      items: { type: "string" },
    },
  },
  required: [
    "intent",
    "confidence",
    "title",
    "summary",
    "rationale",
    "attendees",
    "proposedTime",
    "agendaItems",
    "actionItems",
    "requiredPermissions",
    "status",
    "sourceMessages",
    "missingInformation",
  ],
} as const;

export const calendarEventExecutionResultSchema = z
  .object({
    status: z.enum(["executed", "partial_success", "failed"]),
    note: z.string(),
    eventId: z.string().nullable(),
    htmlLink: z.string().nullable(),
    meetLink: z.string().nullable(),
    meetLinkStatus: z.enum(["created", "missing"]),
    attendees: z.array(
      z
        .object({
          email: z.string(),
          displayName: z.string().nullable(),
        })
        .strict()
    ),
    calendarId: z.string(),
  })
  .strict();

export const gmailDraftExecutionResultSchema = z
  .object({
    status: z.enum(["executed", "partial_success", "failed"]),
    note: z.string(),
    draftId: z.string().nullable(),
    messageId: z.string().nullable(),
    threadId: z.string().nullable(),
    recipients: z.array(z.string()),
    subject: z.string(),
  })
  .strict();

export const gmailSendExecutionResultSchema = z
  .object({
    status: z.enum(["executed", "failed"]),
    note: z.string(),
    messageId: z.string().nullable(),
    threadId: z.string().nullable(),
    recipients: z.array(z.string()),
    subject: z.string(),
    sentFromDraftId: z.string().nullable(),
  })
  .strict();

export const slackPostExecutionResultSchema = z
  .object({
    status: z.enum(["executed", "failed"]),
    note: z.string(),
    channelId: z.string().nullable(),
    messageTs: z.string().nullable(),
  })
  .strict();

export const meetingExecutionStateSchema = z
  .object({
    calendarEvent: calendarEventExecutionResultSchema.nullable(),
    gmailDraft: gmailDraftExecutionResultSchema.nullable(),
    gmailSend: gmailSendExecutionResultSchema.nullable(),
    slackPost: slackPostExecutionResultSchema.nullable(),
  })
  .strict();

export const meetingToolNameSchema = z.enum([
  "createCalendarEvent",
  "draftAgendaEmail",
  "sendAgendaEmail",
]);

export const meetingToolExecutionRequestSchema = z
  .object({
    runId: z.string().trim().optional(),
    workspaceId: z.string().trim().optional(),
    demoScenarioId: z
      .enum([
        "happy_path",
        "clarification_case",
        "permission_blocked",
        "partial_success_case",
      ])
      .optional(),
    toolName: meetingToolNameSchema,
    plan: meetingPlanSchema,
    executionState: meetingExecutionStateSchema.optional(),
  })
  .strict();

export const meetingToolExecutionResponseSchema = z
  .object({
    runId: z.string(),
    durationMs: z.number().int().nonnegative(),
    demo: z
      .object({
        enabled: z.boolean(),
        scenarioId: z.string().nullable(),
        label: z.string().nullable(),
        simulated: z.boolean(),
        note: z.string().nullable(),
      })
      .strict(),
    toolName: meetingToolNameSchema,
    status: z.enum(["blocked", "executed", "partial_success", "failed"]),
    mocked: z.boolean(),
    note: z.string(),
    permissionStatus: permissionStatusResultSchema,
    googleStatus: googleConnectionStatusSchema,
    missingPermissions: z.array(z.string()),
    blockedReasons: z.array(z.string()),
    executionState: meetingExecutionStateSchema,
  })
  .strict();

export type MeetingAttendee = z.infer<typeof meetingAttendeeSchema>;
export type MeetingPlan = z.infer<typeof meetingPlanSchema>;
export type MeetingContextMessage = z.infer<typeof meetingContextMessageSchema>;
export type MeetingContext = z.infer<typeof meetingContextSchema>;
export type MeetingPlanRequest = z.infer<typeof meetingPlanRequestSchema>;
export type MeetingPlanResponse = z.infer<typeof meetingPlanResponseSchema>;
export type CalendarEventExecutionResult = z.infer<
  typeof calendarEventExecutionResultSchema
>;
export type GmailDraftExecutionResult = z.infer<
  typeof gmailDraftExecutionResultSchema
>;
export type GmailSendExecutionResult = z.infer<
  typeof gmailSendExecutionResultSchema
>;
export type SlackPostExecutionResult = z.infer<typeof slackPostExecutionResultSchema>;
export type MeetingExecutionState = z.infer<typeof meetingExecutionStateSchema>;
export type MeetingToolExecutionRequest = z.infer<typeof meetingToolExecutionRequestSchema>;
export type MeetingToolExecutionResponse = z.infer<typeof meetingToolExecutionResponseSchema>;

export function buildEmptyMeetingPlan(
  overrides?: Partial<MeetingPlan>
): MeetingPlan {
  return meetingPlanSchema.parse({
    intent: "no_action",
    confidence: 0,
    title: "No meeting plan proposed",
    summary: "The provided Slack context does not justify scheduling a meeting.",
    rationale: "No direct request or strong coordination signal for a meeting was found.",
    attendees: [],
    proposedTime: {
      naturalLanguage: null,
      isoStart: null,
      isoEnd: null,
      timezone: null,
      source: "missing",
    },
    agendaItems: [],
    actionItems: [],
    requiredPermissions: [],
    status: "draft",
    sourceMessages: [],
    missingInformation: [],
    ...overrides,
  });
}
