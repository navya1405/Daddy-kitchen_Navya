"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

import { cn } from "@/lib/utils";

type ClubCopyCodeButtonProps = {
  code: string;
};

export function ClubCopyCodeButton({ code }: ClubCopyCodeButtonProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
      // Clipboard can be unavailable (insecure context / denied permission);
      // the code is still shown so the customer can copy it manually.
      return;
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={copied ? "Code copied" : `Copy code ${code}`}
      className={cn(
        "inline-flex items-center gap-2 rounded-full border border-black/10 bg-white/80 py-1.5 pl-3.5 pr-2.5 text-sm font-bold tracking-wide text-primary-950 shadow-sm transition hover:bg-white",
        copied && "border-emerald-300 bg-emerald-50 text-emerald-700",
      )}
    >
      <span className="font-mono uppercase">{code}</span>
      {copied ? (
        <Check className="size-4" />
      ) : (
        <Copy className="size-4 opacity-70" />
      )}
    </button>
  );
}
