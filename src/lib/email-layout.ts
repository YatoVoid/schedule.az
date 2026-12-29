import type { Locale } from "@/lib/i18n/core";

// Email clients don't load webfonts or modern color functions reliably, so
// these are the site's colors as plain hex with system font stacks.
export const EMAIL = {
  ink: "#101a17",
  muted: "#5d6763",
  primary: "#1c5038",
  ground: "#fbf9f5",
  line: "#e9e4da",
  serif: "-apple-system,'Segoe UI',Helvetica,Arial,sans-serif",
  font: "-apple-system,'Segoe UI',Helvetica,Arial,sans-serif",
};

// Store and customer text is user-controlled: escape everything.
export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export type EmailContent = {
  locale: Locale;
  heading: string;
  intro: string;
  // Label and value pairs shown as the appointment summary.
  details?: [string, string | null | undefined][];
  note?: string | null;
  action?: { label: string; url: string } | null;
  links?: { label: string; url: string }[];
  outro?: string | null;
  footnote?: { text: string; linkLabel: string; url: string } | null;
};

// One layout for every message, rendered as both HTML and plain text.
export function renderEmail(c: EmailContent): { text: string; html: string } {
  const details = (c.details ?? []).filter((d): d is [string, string] => !!d[1]);
  const links = [...(c.action ? [c.action] : []), ...(c.links ?? [])];

  const text = [
    c.intro,
    "",
    ...details.map(([k, v]) => `${k}: ${v}`),
    c.note ? `\n${c.note}` : null,
    ...links.map((l) => `\n${l.label}: ${l.url}`),
    c.outro ? `\n${c.outro}` : null,
    c.footnote ? `\n${c.footnote.text} ${c.footnote.linkLabel}: ${c.footnote.url}` : null,
  ]
    .filter((l) => l !== null)
    .join("\n");

  const html = [
    `<!doctype html><html lang="${c.locale}"><body style="margin:0;padding:24px 12px;background:${EMAIL.ground};font-family:${EMAIL.font};color:${EMAIL.ink}">`,
    `<div style="max-width:520px;margin:0 auto">`,
    `<p style="font-family:${EMAIL.serif};font-size:20px;font-weight:bold;color:${EMAIL.primary};margin:0 0 16px">Schedule.az</p>`,
    `<div style="background:#ffffff;border:1px solid ${EMAIL.line};border-radius:16px;padding:24px;font-size:15px;line-height:1.55">`,
    `<h1 style="font-family:${EMAIL.serif};font-size:24px;line-height:1.25;margin:0 0 12px">${esc(c.heading)}</h1>`,
    `<p style="margin:0 0 16px">${esc(c.intro)}</p>`,
    details.length
      ? `<table role="presentation" style="width:100%;border-collapse:collapse;margin:0 0 16px">${details
          .map(
            ([k, v]) =>
              `<tr><td style="padding:8px 12px 8px 0;border-top:1px solid ${EMAIL.line};color:${EMAIL.muted};vertical-align:top;white-space:nowrap">${esc(k)}</td><td style="padding:8px 0;border-top:1px solid ${EMAIL.line};font-weight:600">${esc(v)}</td></tr>`,
          )
          .join("")}</table>`
      : "",
    c.note ? `<p style="margin:0 0 16px;padding:12px;background:${EMAIL.ground};border-radius:10px">${esc(c.note)}</p>` : "",
    c.action
      ? `<p style="margin:0 0 16px"><a href="${esc(c.action.url)}" style="display:inline-block;background:${EMAIL.primary};color:#ffffff;text-decoration:none;border-radius:999px;padding:12px 22px;font-weight:600">${esc(c.action.label)}</a></p>`
      : "",
    ...(c.links ?? []).map(
      (l) => `<p style="margin:0 0 12px"><a href="${esc(l.url)}" style="color:${EMAIL.primary}">${esc(l.label)}</a></p>`,
    ),
    c.outro ? `<p style="margin:0;color:${EMAIL.muted}">${esc(c.outro)}</p>` : "",
    `</div>`,
    c.footnote
      ? `<p style="color:${EMAIL.muted};font-size:12px;margin:16px 4px 0">${esc(c.footnote.text)} <a href="${esc(c.footnote.url)}" style="color:${EMAIL.muted}">${esc(c.footnote.linkLabel)}</a></p>`
      : "",
    `</div></body></html>`,
  ].join("");

  return { text, html };
}
