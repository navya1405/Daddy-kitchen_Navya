"use client";

import { useEffect, useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";

import type { AdminFeedbackListItemDto, Market } from "@repo/shared";

import { FieldError, fieldErrorInputClass } from "@/components/shared/field-error";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useReplyToAdminFeedback } from "@/hooks/admin/feedback/use-feedback";
import { getErrorMessage } from "@/lib/error";
import { FIELD_LIMITS, validateTextField } from "@/lib/form-validation";
import { cn } from "@/lib/utils";

type FeedbackReplyDialogProps = {
  market: Market;
  feedback: AdminFeedbackListItemDto | null;
  open: boolean;
  allowReply?: boolean;
  onOpenChange: (open: boolean) => void;
};

export function FeedbackReplyDialog({
  market,
  feedback,
  open,
  allowReply = true,
  onOpenChange,
}: FeedbackReplyDialogProps) {
  const [message, setMessage] = useState("");
  const [messageError, setMessageError] = useState<string | undefined>();
  const replyMutation = useReplyToAdminFeedback(market);

  useEffect(() => {
    if (open) {
      setMessage("");
      setMessageError(undefined);
    }
  }, [open]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!feedback) return;
    const messageValidation = validateTextField(message, {
      required: "Enter a reply message.",
      max: FIELD_LIMITS.feedbackMessage,
    });
    if (messageValidation) {
      setMessageError(messageValidation);
      return;
    }
    setMessageError(undefined);

    try {
      await replyMutation.mutateAsync({
        id: feedback.id,
        data: { message: message.trim() },
      });
      onOpenChange(false);
    } catch (error) {
      toast.error(getErrorMessage(error, "Couldn't send the reply."));
    }
  }

  const submitError = replyMutation.error
    ? getErrorMessage(replyMutation.error, "Couldn't send the reply.")
    : null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {allowReply ? "Reply to" : "Review details for"} review{" "}
            {feedback?.orderReference}
          </DialogTitle>
          <DialogDescription>
            {allowReply
              ? "Your reply marks this review as responded."
              : "View the customer review, dish ratings, and previous responses."}
          </DialogDescription>
        </DialogHeader>

        {feedback?.reviewText ? (
          <blockquote className="rounded-md border-l-2 border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
            “{feedback.reviewText}”
          </blockquote>
        ) : null}

        {feedback && feedback.items.length > 0 ? (
          <div className="space-y-2 rounded-md border border-border bg-muted/30 p-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Dish-level reviews
            </p>
            {feedback.items.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-start justify-between gap-2 rounded-md bg-card px-3 py-2 text-sm"
              >
                <div className="min-w-0">
                  <p className="font-medium text-foreground">
                    {item.itemName ?? "Dish"}
                  </p>
                  {item.reviewText ? (
                    <p className="mt-1 text-muted-foreground">
                      {item.reviewText}
                    </p>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <StarRow value={item.rating} />
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {item.rating}/5
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : null}

        {feedback && feedback.replies.length > 0 ? (
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Previous replies
            </p>
            {feedback.replies.map((reply) => (
              <div
                key={reply.id}
                className="rounded-md border border-border bg-card p-2 text-sm"
              >
                <p className="text-foreground">{reply.message}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {reply.authorName ?? "Staff"}
                </p>
              </div>
            ))}
          </div>
        ) : null}

        {allowReply ? (
          <form onSubmit={handleSubmit} className="space-y-4">
            {submitError ? (
              <Alert variant="destructive">
                <AlertDescription>{submitError}</AlertDescription>
              </Alert>
            ) : null}

            <div className="space-y-2">
              <Label
                htmlFor="reply-message"
                className={messageError ? "text-destructive" : undefined}
              >
                Reply
              </Label>
              <Textarea
                id="reply-message"
                value={message}
                onChange={(event) => {
                  setMessage(event.target.value);
                  setMessageError(undefined);
                }}
                rows={4}
                placeholder="Write a response to this customer…"
                maxLength={FIELD_LIMITS.feedbackMessage}
                aria-invalid={Boolean(messageError)}
                className={fieldErrorInputClass(Boolean(messageError))}
              />
              <FieldError message={messageError} />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={replyMutation.isPending}>
                {replyMutation.isPending ? "Sending…" : "Send reply"}
              </Button>
            </DialogFooter>
          </form>
        ) : (
          <DialogFooter>
            <Button type="button" onClick={() => onOpenChange(false)}>
              Close
            </Button>
          </DialogFooter>
        )}
      </DialogContent>
    </Dialog>
  );
}

function StarRow({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-0.5 text-amber-400">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn("size-3.5", star <= value && "fill-amber-400")}
          strokeWidth={star <= value ? 0 : 1.75}
        />
      ))}
    </div>
  );
}
