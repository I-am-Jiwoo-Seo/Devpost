"use client";

import type { ReactNode } from "react";
import { CalendarDays, Mail, MailCheck, MessageSquareText, Video } from "lucide-react";

import type { MeetingExecutionState } from "@/lib/agents/schemas/meeting-plan";

interface MeetingOutputCardsProps {
  executionState: MeetingExecutionState;
}

function getStatusTone(status: "executed" | "partial_success" | "failed") {
  switch (status) {
    case "executed":
      return "border-emerald-200 bg-emerald-50/70 text-emerald-700";
    case "partial_success":
      return "border-amber-200 bg-amber-50/70 text-amber-700";
    default:
      return "border-rose-200 bg-rose-50/70 text-rose-700";
  }
}

export function MeetingOutputCards({ executionState }: MeetingOutputCardsProps) {
  const cards: ReactNode[] = [];

  if (executionState.calendarEvent) {
    const result = executionState.calendarEvent;
    cards.push(
      <article
        key="calendar"
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <CalendarDays className="size-4 text-sky-600" />
              Calendar event created
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-600">{result.note}</p>
          </div>
          <span className={`rounded-full border px-3 py-1 text-[11px] font-medium ${getStatusTone(result.status)}`}>
            {result.status === "partial_success" ? "Partial" : result.status === "failed" ? "Failed" : "Success"}
          </span>
        </div>
        <div className="mt-4 space-y-2 text-sm text-slate-600">
          <p><span className="font-medium text-slate-900">Calendar:</span> {result.calendarId}</p>
          <p><span className="font-medium text-slate-900">Attendees:</span> {result.attendees.length ? result.attendees.map((attendee) => attendee.email).join(", ") : "None passed to Google"}</p>
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-sm">
          {result.htmlLink ? (
            <a className="text-sky-700 underline" href={result.htmlLink} target="_blank" rel="noreferrer">
              Open calendar event
            </a>
          ) : null}
          {result.meetLink ? (
            <a className="text-sky-700 underline" href={result.meetLink} target="_blank" rel="noreferrer">
              Open Meet link
            </a>
          ) : null}
        </div>
      </article>
    );

    if (result.meetLink || result.meetLinkStatus === "missing") {
      cards.push(
        <article
          key="meet"
          className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Video className="size-4 text-violet-600" />
                Google Meet link
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {result.meetLink
                  ? "Meet was attached to the event and is ready to share."
                  : "The event was created, but Google Meet was not attached."}
              </p>
            </div>
            <span className={`rounded-full border px-3 py-1 text-[11px] font-medium ${result.meetLink ? "border-emerald-200 bg-emerald-50/70 text-emerald-700" : "border-amber-200 bg-amber-50/70 text-amber-700"}`}>
              {result.meetLink ? "Created" : "Missing"}
            </span>
          </div>
          {result.meetLink ? (
            <a className="mt-4 inline-flex text-sm text-sky-700 underline" href={result.meetLink} target="_blank" rel="noreferrer">
              {result.meetLink}
            </a>
          ) : null}
        </article>
      );
    }
  }

  if (executionState.gmailDraft) {
    const result = executionState.gmailDraft;
    cards.push(
      <article
        key="draft"
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Mail className="size-4 text-slate-700" />
              Gmail draft created
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-600">{result.note}</p>
          </div>
          <span className={`rounded-full border px-3 py-1 text-[11px] font-medium ${getStatusTone(result.status)}`}>
            {result.status === "partial_success" ? "Partial" : result.status === "failed" ? "Failed" : "Success"}
          </span>
        </div>
        <div className="mt-4 space-y-2 text-sm text-slate-600">
          <p><span className="font-medium text-slate-900">Recipients:</span> {result.recipients.length ? result.recipients.join(", ") : "No recipients resolved"}</p>
          <p><span className="font-medium text-slate-900">Subject:</span> {result.subject}</p>
          <p><span className="font-medium text-slate-900">Draft id:</span> {result.draftId ?? "Missing"}</p>
        </div>
      </article>
    );
  }

  if (executionState.gmailSend) {
    const result = executionState.gmailSend;
    cards.push(
      <article
        key="send"
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <MailCheck className="size-4 text-emerald-600" />
              Email sent
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-600">{result.note}</p>
          </div>
          <span className={`rounded-full border px-3 py-1 text-[11px] font-medium ${getStatusTone(result.status)}`}>
            {result.status === "failed" ? "Failed" : "Sent"}
          </span>
        </div>
        <div className="mt-4 space-y-2 text-sm text-slate-600">
          <p><span className="font-medium text-slate-900">Recipients:</span> {result.recipients.length ? result.recipients.join(", ") : "None"}</p>
          <p><span className="font-medium text-slate-900">Subject:</span> {result.subject}</p>
          <p><span className="font-medium text-slate-900">Message id:</span> {result.messageId ?? "Missing"}</p>
        </div>
      </article>
    );
  }


  if (executionState.slackPost) {
    const result = executionState.slackPost;
    cards.push(
      <article
        key="slack-post"
        className="rounded-3xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <MessageSquareText className="size-4 text-indigo-600" />
              Slack update posted
            </div>
            <p className="mt-2 text-sm leading-6 text-slate-600">{result.note}</p>
          </div>
          <span className={`rounded-full border px-3 py-1 text-[11px] font-medium ${result.status === "failed" ? "border-rose-200 bg-rose-50/70 text-rose-700" : "border-emerald-200 bg-emerald-50/70 text-emerald-700"}`}>
            {result.status === "failed" ? "Failed" : "Posted"}
          </span>
        </div>
        <div className="mt-4 space-y-2 text-sm text-slate-600">
          <p><span className="font-medium text-slate-900">Channel:</span> {result.channelId ?? "Unknown"}</p>
          <p><span className="font-medium text-slate-900">Slack message ts:</span> {result.messageTs ?? "Missing"}</p>
        </div>
      </article>
    );
  }
  if (!cards.length) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-500">
        No execution outputs yet. Approve the workflow or run an available step to generate results.
      </div>
    );
  }

  return <div className="grid gap-4 md:grid-cols-2">{cards}</div>;
}


