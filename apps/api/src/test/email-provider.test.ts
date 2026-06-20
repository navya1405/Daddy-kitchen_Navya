import { beforeEach, describe, expect, it, vi } from "vitest";

describe("SMTP email provider", () => {
  beforeEach(() => {
    vi.resetModules();
    delete process.env.SMTP_HOST;
    delete process.env.SMTP_FROM;
  });

  it("fails clearly when SMTP config is missing", async () => {
    const { sendSmtpEmail } =
      await import("@/modules/notifications/email-provider.js");

    await expect(
      sendSmtpEmail({
        to: "customer@example.com",
        subject: "Order update",
        text: "Your order is ready.",
      }),
    ).rejects.toMatchObject({
      code: "SMTP_NOT_CONFIGURED",
      statusCode: 503,
      message: "SMTP email is not configured.",
    });
  });
});
