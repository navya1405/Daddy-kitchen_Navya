import { sendSmtpEmail } from "@/modules/notifications/email-provider.js";

type Args = {
  to?: string;
  subject: string;
  text: string;
};

const DEFAULT_SUBJECT = "Daddy's Kitchen SMTP test";
const DEFAULT_TEXT =
  "This is a test email from the Daddy's Kitchen notification module.";

async function main() {
  const args = parseArgs(process.argv.slice(2));

  if (!args.to) {
    printUsage();
    process.exitCode = 1;
    return;
  }

  const result = await sendSmtpEmail({
    to: args.to,
    subject: args.subject,
    text: args.text,
  });

  console.log(
    JSON.stringify(
      {
        ok: true,
        providerMessageId: result.messageId ?? null,
        accepted: result.accepted,
        rejected: result.rejected,
      },
      null,
      2,
    ),
  );
}

function parseArgs(argv: string[]): Args {
  const args: Args = {
    subject: DEFAULT_SUBJECT,
    text: DEFAULT_TEXT,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const next = argv[index + 1];

    if (arg === "--") {
      continue;
    }

    if (arg === "--to" && next) {
      args.to = next;
      index += 1;
      continue;
    }

    if (arg === "--subject" && next) {
      args.subject = next;
      index += 1;
      continue;
    }

    if (arg === "--text" && next) {
      args.text = next;
      index += 1;
    }
  }

  return args;
}

function printUsage() {
  console.error(
    [
      "Usage:",
      "  pnpm --filter @repo/api test:email -- --to recipient@example.com",
      "",
      "Optional:",
      '  --subject "SMTP test"',
      '  --text "Message body"',
    ].join("\n"),
  );
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
