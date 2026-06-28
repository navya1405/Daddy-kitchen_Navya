import type { Market } from "@repo/shared";

export function formatPostalCodeInput(value: string, market: Market) {
  if (market === "UK") {
    const compact = value.replace(/\s+/g, "").toUpperCase();
    return compact.length > 3
      ? `${compact.slice(0, -3)} ${compact.slice(-3)}`
      : compact;
  }

  return value.replace(/\s+/g, "").toUpperCase();
}

export function formatPostalCodeListInput(value: string, market: Market) {
  return value
    .split(/([\n,;]+)/)
    .map((entry) =>
      /^[\n,;]+$/.test(entry) ? entry : formatPostalCodeInput(entry, market),
    )
    .join("");
}
