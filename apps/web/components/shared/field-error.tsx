import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

type FieldErrorProps = {
  message?: string | null;
  id?: string;
  className?: string;
};

/** Inline validation message shown directly below a form field. */
export function FieldError({ message, id, className }: FieldErrorProps) {
  if (!message) return null;

  return (
    <p
      id={id}
      role="alert"
      className={cn("text-sm font-medium text-destructive", className)}
    >
      {message}
    </p>
  );
}

type FieldLabelProps = {
  htmlFor: string;
  hasError?: boolean;
  children: ReactNode;
  className?: string;
};

/** Label that turns destructive when the field has an error. */
export function FieldLabel({
  htmlFor,
  hasError,
  children,
  className,
}: FieldLabelProps) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn(
        "text-sm font-medium leading-none",
        hasError ? "text-destructive" : "text-foreground",
        className,
      )}
    >
      {children}
    </label>
  );
}

export function fieldErrorInputClass(hasError: boolean) {
  return hasError ? "border-destructive focus-visible:ring-destructive/30" : "";
}
