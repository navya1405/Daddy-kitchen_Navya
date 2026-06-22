import type { SuperAdminAuditLogEntryDto } from "@repo/shared";

// Humanise a SCREAMING_SNAKE action ("UPDATE_PLATFORM_CONFIG" → "Update platform
// config") and a kebab/snake module ("superadmin-settings" → "Settings") for
// display. The raw strings remain the filter values; these are labels only.
export function humanizeAction(action: string): string {
  const words = action.toLowerCase().replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

export function humanizeModule(module: string): string {
  const stripped = module.replace(/^superadmin[-_]?/, "");
  const words = stripped.replace(/[-_]/g, " ").trim();
  if (!words) return "Super Admin";
  return words
    .split(" ")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export function formatActor(entry: SuperAdminAuditLogEntryDto): string {
  if (entry.actorName) return entry.actorName;
  if (entry.actorEmail) return entry.actorEmail;
  return entry.actorType === "user" ? "Unknown user" : "System";
}

export function formatTimestamp(iso: string, locale: string): string {
  return new Date(iso).toLocaleString(locale, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}
