import { createCalendarEventTool } from "@/lib/agents/tools/create-calendar-event";
import { draftAgendaEmailTool } from "@/lib/agents/tools/draft-agenda-email";
import { proposeMeetingTool } from "@/lib/agents/tools/propose-meeting";
import { readSlackContextTool } from "@/lib/agents/tools/read-slack-context";
import { sendAgendaEmailTool } from "@/lib/agents/tools/send-agenda-email";

export const agentToolRegistry = {
  readSlackContext: readSlackContextTool,
  proposeMeeting: proposeMeetingTool,
  createCalendarEvent: createCalendarEventTool,
  draftAgendaEmail: draftAgendaEmailTool,
  sendAgendaEmail: sendAgendaEmailTool,
} as const;

export type AgentToolName = keyof typeof agentToolRegistry;
export type MeetingActionToolName = "createCalendarEvent" | "draftAgendaEmail" | "sendAgendaEmail";

export function listSensitiveMeetingTools() {
  return [
    agentToolRegistry.createCalendarEvent,
    agentToolRegistry.draftAgendaEmail,
    agentToolRegistry.sendAgendaEmail,
  ] as const;
}

export function getAgentTool(toolName: AgentToolName) {
  return agentToolRegistry[toolName];
}

export function getMeetingActionTool(toolName: MeetingActionToolName) {
  switch (toolName) {
    case "createCalendarEvent":
      return agentToolRegistry.createCalendarEvent;
    case "draftAgendaEmail":
      return agentToolRegistry.draftAgendaEmail;
    default:
      return agentToolRegistry.sendAgendaEmail;
  }
}
