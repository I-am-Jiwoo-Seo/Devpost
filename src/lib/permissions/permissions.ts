import { z } from "zod";

export const permissionIds = [
  "google.calendar.create_event",
  "google.calendar.read_availability",
  "gmail.compose_draft",
  "gmail.send_email",
] as const;

export const permissionIdSchema = z.enum(permissionIds);

export type AgentPermissionId = (typeof permissionIds)[number];
export type PermissionRiskLevel = "low" | "medium" | "high";
export type PermissionCategory = "google_calendar" | "gmail";

export interface PermissionDefinition {
  id: AgentPermissionId;
  label: string;
  description: string;
  riskLevel: PermissionRiskLevel;
  category: PermissionCategory;
  tools: string[];
}

export const permissionRegistry = {
  "google.calendar.create_event": {
    id: "google.calendar.create_event",
    label: "Create calendar events",
    description:
      "Allow the agent to create calendar events for confirmed meeting plans.",
    riskLevel: "medium",
    category: "google_calendar",
    tools: ["createCalendarEvent"],
  },
  "google.calendar.read_availability": {
    id: "google.calendar.read_availability",
    label: "Read calendar availability",
    description:
      "Allow the agent to inspect free/busy availability for scheduling decisions.",
    riskLevel: "medium",
    category: "google_calendar",
    tools: [],
  },
  "gmail.compose_draft": {
    id: "gmail.compose_draft",
    label: "Draft agenda emails",
    description:
      "Allow the agent to prepare agenda or clarification email drafts without sending them.",
    riskLevel: "low",
    category: "gmail",
    tools: ["draftAgendaEmail"],
  },
  "gmail.send_email": {
    id: "gmail.send_email",
    label: "Send emails",
    description:
      "Allow the agent to send agenda or follow-up emails on the user's behalf.",
    riskLevel: "high",
    category: "gmail",
    tools: ["sendAgendaEmail"],
  },
} satisfies Record<AgentPermissionId, PermissionDefinition>;

export function isPermissionId(value: string): value is AgentPermissionId {
  return value in permissionRegistry;
}

export function listPermissionDefinitions(): PermissionDefinition[] {
  return permissionIds.map((permissionId) => permissionRegistry[permissionId]);
}

export function getPermissionDefinition(permissionId: AgentPermissionId): PermissionDefinition {
  return permissionRegistry[permissionId];
}
