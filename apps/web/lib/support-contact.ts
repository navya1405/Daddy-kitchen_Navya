const raw =
  typeof process.env.NEXT_PUBLIC_SUPPORT_EMAIL === "string"
    ? process.env.NEXT_PUBLIC_SUPPORT_EMAIL.trim()
    : "";

export const SUPPORT_EMAIL =
  raw.length > 0 ? raw : "support@daddyskitchenuk.com";

const helpSubject = encodeURIComponent("Daddy's Kitchen — Help & support");

export const SUPPORT_MAILTO = `mailto:${SUPPORT_EMAIL}?subject=${helpSubject}`;

const feedbackSubject = encodeURIComponent("Daddy's Kitchen — Feedback");

export const FEEDBACK_MAILTO = `mailto:${SUPPORT_EMAIL}?subject=${feedbackSubject}`;
