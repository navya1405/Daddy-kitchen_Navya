"use client";

import { PartyPopper } from "lucide-react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

type AccountCreatedSuccessDialogProps = {
  open: boolean;
  onContinue: () => void;
  isBusy?: boolean;
  userName?: string;
};

function fireConfetti() {
  void import("canvas-confetti").then(({ default: confetti }) => {
    const duration = 2200;
    const end = Date.now() + duration;

    const frame = () => {
      confetti({
        particleCount: 3,
        angle: 60,
        spread: 55,
        origin: { x: 0, y: 0.65 },
        colors: ["#2563eb", "#22c55e", "#f59e0b", "#ec4899"],
      });
      confetti({
        particleCount: 3,
        angle: 120,
        spread: 55,
        origin: { x: 1, y: 0.65 },
        colors: ["#2563eb", "#22c55e", "#f59e0b", "#ec4899"],
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    };

    confetti({
      particleCount: 90,
      spread: 72,
      origin: { y: 0.58 },
      colors: ["#2563eb", "#22c55e", "#f59e0b", "#ec4899", "#ffffff"],
    });
    frame();
  });
}

export function AccountCreatedSuccessDialog({
  open,
  onContinue,
  isBusy = false,
  userName,
}: AccountCreatedSuccessDialogProps) {
  useEffect(() => {
    if (!open) return;
    fireConfetti();
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={() => undefined}>
      <DialogContent
        showCloseButton={false}
        className="overflow-hidden border-primary/20 sm:max-w-md"
        onEscapeKeyDown={(event) => event.preventDefault()}
        onPointerDownOutside={(event) => event.preventDefault()}
      >
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-primary/15 to-transparent"
          aria-hidden
        />
        <DialogHeader className="relative items-center text-center">
          <div className="mb-2 flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary ring-1 ring-primary/15">
            <PartyPopper className="size-8" aria-hidden />
          </div>
          <DialogTitle className="text-2xl tracking-tight">
            Account created!
          </DialogTitle>
          <DialogDescription className="max-w-sm text-center text-base leading-relaxed">
            {userName ? (
              <>
                Welcome, <span className="font-semibold text-foreground">{userName}</span>.
                Your email is verified and your account is ready.
              </>
            ) : (
              "Your email is verified and your account is ready."
            )}{" "}
            Sign in to start ordering.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="relative sm:justify-center">
          <Button
            className="min-w-[12rem] rounded-full"
            disabled={isBusy}
            onClick={onContinue}
            type="button"
          >
            {isBusy ? "Redirecting…" : "Continue to sign in"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
