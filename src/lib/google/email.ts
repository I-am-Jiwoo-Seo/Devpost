interface AgendaEmailInput {
  fromEmail: string;
  to: string[];
  subject: string;
  body: string;
}

function normalizeLine(value: string): string {
  return value.replace(/\r?\n/g, "\r\n");
}

export function buildBase64UrlMimeMessage(input: AgendaEmailInput): string {
  const lines = [
    `From: ${input.fromEmail}`,
    input.to.length ? `To: ${input.to.join(", ")}` : "",
    `Subject: ${input.subject}`,
    "MIME-Version: 1.0",
    'Content-Type: text/plain; charset="UTF-8"',
    "",
    normalizeLine(input.body),
  ].filter(Boolean);

  return Buffer.from(lines.join("\r\n"), "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}
