type AuditLevel = "info" | "warn" | "error";

function write(level: AuditLevel, event: string, payload: Record<string, unknown>) {
  const entry = {
    ts: new Date().toISOString(),
    event,
    ...payload,
  };
  const line = JSON.stringify(entry);

  if (level === "error") {
    console.error(line);
    return;
  }

  if (level === "warn") {
    console.warn(line);
    return;
  }

  console.info(line);
}

export function logWorkflowEvent(
  event: string,
  payload: Record<string, unknown>,
  level: AuditLevel = "info"
) {
  write(level, `workflow.${event}`, payload);
}

export function logProviderAction(
  event: string,
  payload: Record<string, unknown>,
  level: AuditLevel = "info"
) {
  write(level, `provider.${event}`, payload);
}
