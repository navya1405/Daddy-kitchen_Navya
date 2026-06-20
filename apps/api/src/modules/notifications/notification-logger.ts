import { logger } from "@/lib/logger.js";

const notificationLogger = logger.child({ module: "notifications" });

type NotificationLogContext = {
  notificationId?: string;
  channel: "email";
  templateKey: string;
  idempotencyKey?: string | null;
};

export function logNotificationSent(context: NotificationLogContext) {
  notificationLogger.info(
    { event: "notification.sent", ...context },
    "notification.sent",
  );
}

export function logNotificationFailed(
  context: NotificationLogContext,
  error: unknown,
) {
  notificationLogger.error(
    {
      event: "notification.failed",
      ...context,
      error:
        error instanceof Error ? error.message : "Unknown notification error.",
    },
    "notification.failed",
  );
}

export function logNotificationSkipped(context: NotificationLogContext) {
  notificationLogger.info(
    { event: "notification.skipped", reason: "idempotent_replay", ...context },
    "notification.skipped",
  );
}

export function logNotificationWorkflowFailed(
  context: Omit<NotificationLogContext, "channel"> & { channel?: "email" },
  error: unknown,
) {
  notificationLogger.error(
    {
      event: "notification.workflow_failed",
      ...context,
      error:
        error instanceof Error ? error.message : "Unknown notification error.",
    },
    "notification.workflow_failed",
  );
}
