import type { MembershipRole } from "@repo/db";

import type { RenderedEmailTemplate } from "@/modules/notifications/notification.types.js";

export type StaffEmailPayload = {
  templateKey: string;
  userName: string;
  role: MembershipRole;
  outletName: string | null;
  market: string;
};

export function renderStaffRoleAssignedEmail(
  payload: StaffEmailPayload,
): RenderedEmailTemplate {
  return renderStaffEmail(payload, {
    subject: "You've been assigned a staff role",
    headline: "You've been assigned a staff role.",
    body: "Your Daddy's Kitchen staff access is active.",
  });
}

export function renderStaffRoleChangedEmail(
  payload: StaffEmailPayload,
): RenderedEmailTemplate {
  return renderStaffEmail(payload, {
    subject: "Your staff role has changed",
    headline: "Your staff role has changed.",
    body: "Your Daddy's Kitchen staff access has been updated.",
  });
}

export function renderStaffRoleDeactivatedEmail(
  payload: StaffEmailPayload,
): RenderedEmailTemplate {
  return renderStaffEmail(payload, {
    subject: "Your staff role has been deactivated",
    headline: "Your staff role has been deactivated.",
    body: "You no longer have this Daddy's Kitchen staff role.",
  });
}

export function renderAdminAccessGrantedEmail(
  payload: StaffEmailPayload,
): RenderedEmailTemplate {
  return renderStaffEmail(payload, {
    subject: "You've been granted outlet admin access",
    headline: "You've been granted outlet admin access.",
    body: "Your Daddy's Kitchen admin access is active.",
  });
}

function renderStaffEmail(
  payload: StaffEmailPayload,
  copy: { subject: string; headline: string; body: string },
): RenderedEmailTemplate {
  const lines = [
    `Hi ${payload.userName},`,
    "",
    copy.headline,
    copy.body,
    "",
    `Role: ${label(payload.role)}`,
    payload.outletName ? `Outlet: ${payload.outletName}` : null,
    `Market: ${payload.market}`,
  ].filter((line): line is string => line !== null);

  const html = lines
    .map((line) => (line ? `<p>${escapeHtml(line)}</p>` : "<br>"))
    .join("\n");

  return {
    subject: copy.subject,
    text: lines.join("\n"),
    html,
  };
}

function label(value: string) {
  return value.replaceAll("_", " ");
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
