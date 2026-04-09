import { resolveMarketFromHost } from "../packages/config/src/index.ts";

const checks: Array<{ host: string; expected: "UK" | "IN" }> = [
  { host: "uk.daddyskitchen.localhost", expected: "UK" },
  { host: "uk-api.daddyskitchen.localhost", expected: "UK" },
  { host: "staging-uk.daddyskitchen.com", expected: "UK" },
  { host: "in.daddyskitchen.localhost", expected: "IN" },
  { host: "in-api.daddyskitchen.localhost", expected: "IN" },
  { host: "staging-in.daddyskitchen.com", expected: "IN" },
];

for (const check of checks) {
  const market = resolveMarketFromHost(check.host);
  if (market !== check.expected) {
    throw new Error(
      `Expected ${check.expected} for host ${check.host}, got ${market}`,
    );
  }
}

console.log(`Host market checks passed (${checks.length} cases).`);
