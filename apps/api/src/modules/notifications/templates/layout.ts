import type { RenderedEmailTemplate } from "@/modules/notifications/notification.types.js";

/**
 * Shared branded HTML layout for all transactional emails.
 *
 * Every template builds its plain-text body itself (kept as the accessible /
 * fallback version) and hands structured content to {@link renderBrandedEmail},
 * which wraps it in a consistent, email-client-safe HTML shell.
 *
 * Constraints that shape this file:
 * - Gmail/Outlook strip <style> blocks and external CSS, so every style is
 *   inline.
 * - Layout is table-based (not flexbox/grid) for Outlook compatibility.
 * - Colours mirror the web app's brand tokens (globals.css): primary blue on a
 *   light, warm-neutral surface.
 */

const BRAND = {
  name: "Daddy's Kitchen",
  primary: "#2563eb",
  primaryDark: "#1d4ed8",
  page: "#f4f5f7",
  surface: "#ffffff",
  ink: "#1c1917",
  muted: "#6b7280",
  faint: "#9ca3af",
  border: "#e5e7eb",
  accentTint: "#eff6ff",
  footerBg: "#f9fafb",
} as const;

const FONT_STACK =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export type EmailButton = { label: string; url: string };
export type EmailDetail = { label: string; value: string };

/** A prominent boxed value — e.g. an OTP code or a gift-card code. */
export type EmailHighlight = {
  label: string;
  value: string;
  caption?: string;
};

/** Visual tone for a callout strip. */
export type EmailCalloutTone = "info" | "success" | "danger" | "neutral";

/** A tinted, left-bordered strip for asides ("didn't request this?", etc). */
export type EmailCallout = {
  title?: string;
  body: string;
  tone?: EmailCalloutTone;
};

export type BrandedEmailContent = {
  subject: string;
  /** Hidden inbox-preview text shown after the subject in most clients. */
  preheader?: string;
  /** Small caps label shown top-right of the header, e.g. "VERIFICATION". */
  sectionLabel?: string;
  /** Opening line, e.g. "Hi Sam,". */
  greeting?: string;
  headline: string;
  /** Body copy paragraphs, in order. */
  paragraphs?: string[];
  highlight?: EmailHighlight;
  details?: EmailDetail[];
  button?: EmailButton;
  callout?: EmailCallout;
  /** Additional callout strips rendered after {@link callout}, in order. */
  callouts?: EmailCallout[];
  /** Sign-off paragraphs shown after the primary content. */
  closing?: string[];
};

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function paragraph(text: string, color: string = BRAND.ink): string {
  return `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:${color};">${escapeHtml(
    text,
  )}</p>`;
}

function renderHighlight(highlight: EmailHighlight): string {
  const caption = highlight.caption
    ? `<div style="margin-top:12px;font-size:13px;color:${BRAND.faint};">${escapeHtml(
        highlight.caption,
      )}</div>`
    : "";
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;">
      <tr>
        <td align="center" style="background:${BRAND.accentTint};border:1px solid ${BRAND.border};border-radius:10px;padding:24px 16px;">
          <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${BRAND.muted};font-weight:600;">${escapeHtml(
            highlight.label,
          )}</div>
          <div style="margin-top:12px;font-size:34px;line-height:1.1;font-weight:700;letter-spacing:6px;color:${BRAND.primaryDark};">${escapeHtml(
            highlight.value,
          )}</div>
          ${caption}
        </td>
      </tr>
    </table>`;
}

function renderDetails(details: EmailDetail[]): string {
  const rows = details
    .map(
      (detail, index) => `
      <tr>
        <td style="padding:10px 0;${
          index === 0 ? "" : `border-top:1px solid ${BRAND.border};`
        }font-size:14px;color:${BRAND.muted};">${escapeHtml(detail.label)}</td>
        <td align="right" style="padding:10px 0;${
          index === 0 ? "" : `border-top:1px solid ${BRAND.border};`
        }font-size:14px;color:${BRAND.ink};font-weight:600;">${escapeHtml(
          detail.value,
        )}</td>
      </tr>`,
    )
    .join("");
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;background:${BRAND.footerBg};border:1px solid ${BRAND.border};border-radius:10px;padding:4px 16px;">
      ${rows}
    </table>`;
}

function renderButton(button: EmailButton): string {
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;">
      <tr>
        <td align="center" style="border-radius:8px;background:${BRAND.primary};">
          <a href="${escapeHtml(
            button.url,
          )}" style="display:inline-block;padding:12px 28px;font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;border-radius:8px;">${escapeHtml(
            button.label,
          )}</a>
        </td>
      </tr>
    </table>`;
}

const CALLOUT_TONES: Record<
  EmailCalloutTone,
  { bg: string; border: string; title: string }
> = {
  info: { bg: BRAND.accentTint, border: "#bfdbfe", title: BRAND.primaryDark },
  success: { bg: "#ecfdf5", border: "#a7f3d0", title: "#047857" },
  danger: { bg: "#fef2f2", border: "#fecaca", title: "#b91c1c" },
  neutral: { bg: BRAND.footerBg, border: BRAND.border, title: BRAND.muted },
};

function renderCallout(callout: EmailCallout): string {
  const tone = CALLOUT_TONES[callout.tone ?? "info"];
  const title = callout.title
    ? `<div style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:${tone.title};font-weight:700;margin-bottom:6px;">${escapeHtml(
        callout.title,
      )}</div>`
    : "";
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 24px;">
      <tr>
        <td style="background:${tone.bg};border:1px solid ${tone.border};border-radius:10px;padding:16px 18px;">
          ${title}
          <div style="font-size:14px;line-height:1.5;color:${BRAND.ink};">${escapeHtml(
            callout.body,
          )}</div>
        </td>
      </tr>
    </table>`;
}

/**
 * Wraps structured content in the shared branded HTML shell and returns a full
 * {@link RenderedEmailTemplate}. Callers pass their own `text` for the
 * plain-text fallback.
 */
export function renderBrandedEmail(
  content: BrandedEmailContent,
  text: string,
): RenderedEmailTemplate {
  const preheader = content.preheader
    ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;height:0;width:0;">${escapeHtml(
        content.preheader,
      )}</div>`
    : "";

  const sectionLabel = content.sectionLabel
    ? `<td align="right" style="font-family:${FONT_STACK};font-size:12px;letter-spacing:2px;text-transform:uppercase;color:rgba(255,255,255,0.85);font-weight:600;vertical-align:middle;">${escapeHtml(
        content.sectionLabel,
      )}</td>`
    : "";

  const greeting = content.greeting ? paragraph(content.greeting) : "";
  const headline = `<h1 style="margin:0 0 16px;font-size:24px;line-height:1.3;font-weight:700;color:${BRAND.ink};">${escapeHtml(
    content.headline,
  )}</h1>`;
  const paragraphs = (content.paragraphs ?? [])
    .map((line) => paragraph(line))
    .join("");
  const highlight = content.highlight ? renderHighlight(content.highlight) : "";
  const details =
    content.details && content.details.length > 0
      ? renderDetails(content.details)
      : "";
  const button = content.button ? renderButton(content.button) : "";
  const callout = [
    ...(content.callout ? [content.callout] : []),
    ...(content.callouts ?? []),
  ]
    .map(renderCallout)
    .join("");
  const closing = (content.closing ?? [])
    .map((line) => paragraph(line, BRAND.muted))
    .join("");

  const html = `<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta http-equiv="X-UA-Compatible" content="IE=edge" />
  <title>${escapeHtml(content.subject)}</title>
</head>
<body style="margin:0;padding:0;background:${BRAND.page};font-family:${FONT_STACK};-webkit-font-smoothing:antialiased;">
  ${preheader}
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BRAND.page};">
    <tr>
      <td align="center" style="padding:24px 12px;">
        <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:${BRAND.surface};border-radius:12px;overflow:hidden;border:1px solid ${BRAND.border};">
          <tr>
            <td style="background:${BRAND.primary};padding:20px 32px;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td style="font-family:${FONT_STACK};font-size:18px;font-weight:700;color:#ffffff;letter-spacing:0.3px;vertical-align:middle;">${escapeHtml(
                    BRAND.name,
                  )}</td>
                  ${sectionLabel}
                </tr>
              </table>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              ${greeting}
              ${headline}
              ${paragraphs}
              ${highlight}
              ${details}
              ${button}
              ${callout}
              ${closing}
            </td>
          </tr>
          <tr>
            <td style="background:${BRAND.footerBg};padding:24px 32px;border-top:1px solid ${BRAND.border};">
              <div style="font-family:${FONT_STACK};font-size:14px;font-weight:700;color:${BRAND.ink};">${escapeHtml(
                BRAND.name,
              )}</div>
              <div style="font-family:${FONT_STACK};font-size:12px;color:${BRAND.faint};margin-top:6px;line-height:1.5;">This is an automated message — please do not reply to this email.</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return {
    subject: content.subject,
    text,
    html,
  };
}
