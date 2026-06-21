"use client";

import { useEffect, useState } from "react";

import type { AdminFeedbackListItemDto, Market } from "@repo/shared";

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

type FeedbackReplyDialogProps = {
  market: Market;
  feedback: AdminFeedbackListItemDto | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function FeedbackReplyDialog({
  market,
  feedback,
  open,
  onOpenChange,
}: FeedbackReplyDialogProps) {
  const [message, setMessage] = useState("");
  const [localError, setLocalError] = useState<string | null>(null);
  const replyMutation = useReplyToAdminFeedback(market);

  useEffect(() => {
    if (open) {
      setMessage("");
      setLocalError(null);
    }
  }, [open]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLocalError(null);

    if (!feedback) return;
    if (!message.trim()) {
      setLocalError("Enter a reply message.");
      return;
    }

    try {
      await replyMutation.mutateAsync({
        id: feedback.id,
        data: { message: message.trim() },
      });
      onOpenChange(false);
    } catch {
      // Surfaced below via the mutation error.
    }
  }

  const submitError =
    localError ??
    (replyMutation.error instanceof Error
      ? replyMutation.error.message
      : null);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Reply to review {feedback?.orderReference}</DialogTitle>
          <DialogDescription>
            Your reply marks this review as responded.
          </DialogDescription>
        </DialogHeader>

        {feedback?.reviewText ? (
          <blockquote className="rounded-md border-l-2 border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
            “{feedback.reviewText}”
          </blockquote>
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

        <form onSubmit={handleSubmit} className="space-y-4">
          {submitError ? (
            <Alert variant="destructive">
              <AlertDescription>{submitError}</AlertDescription>
            </Alert>
          ) : null}

          <div className="space-y-2">
            <Label htmlFor="reply-message">Reply</Label>
            <Textarea
              id="reply-message"
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              rows={4}
              placeholder="Write a response to this customer…"
              required
            />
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
      </DialogContent>
    </Dialog>
  );
}
