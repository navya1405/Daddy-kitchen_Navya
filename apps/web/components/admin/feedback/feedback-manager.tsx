"use client";

import { useEffect, useMemo, useState } from "react";
import { RefreshCw, Search, Star } from "lucide-react";
import { toast } from "sonner";

import type {
  AdminFeedbackListItemDto,
  AdminFeedbackListQuery,
  AdminFeedbackStatus,
  AdminFeedbackStatusFilter,
  Market,
} from "@repo/shared";

import { FeedbackReplyDialog } from "@/components/admin/feedback/feedback-reply-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  useAdminFeedback,
  useSetAdminFeedbackHidden,
} from "@/hooks/admin/feedback/use-feedback";
import { getErrorMessage } from "@/lib/error";
import { cn } from "@/lib/utils";

type FeedbackManagerProps = {
  market: Market;
};

const STATUS_TABS: Array<{
  label: string;
  value: AdminFeedbackStatusFilter;
}> = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "Responded", value: "responded" },
  { label: "Hidden", value: "hidden" },
];

const STATUS_LABELS: Record<AdminFeedbackStatus, string> = {
  pending: "Pending",
  responded: "Responded",
  hidden: "Hidden",
};

const PAGE_SIZE = 20;

export function FeedbackManager({ market }: FeedbackManagerProps) {
  const [status, setStatus] = useState<AdminFeedbackStatusFilter>("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [viewTarget, setViewTarget] =
    useState<AdminFeedbackListItemDto | null>(null);
  const [replyTarget, setReplyTarget] =
    useState<AdminFeedbackListItemDto | null>(null);
  const [visibilityTarget, setVisibilityTarget] =
    useState<AdminFeedbackListItemDto | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const query: AdminFeedbackListQuery = useMemo(
    () => ({
      status,
      page,
      pageSize: PAGE_SIZE,
      ...(search ? { search } : {}),
    }),
    [status, page, search],
  );

  const feedbackQuery = useAdminFeedback(market, query);
  const visibilityMutation = useSetAdminFeedbackHidden(market);
  const data = feedbackQuery.data;
  const counts = data?.counts;

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.18em] text-primary">
            Admin Console
          </p>
          <h1 className="text-2xl font-semibold text-foreground">
            Customer Feedback
          </h1>
          <p className="text-sm text-muted-foreground">
            Read and respond to reviews for your outlet.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="gap-1"
          onClick={() => void feedbackQuery.refetch()}
          disabled={feedbackQuery.isFetching}
        >
          <RefreshCw
            className={cn(
              "size-3.5",
              feedbackQuery.isFetching && "animate-spin",
            )}
          />
          Refresh
        </Button>
      </header>

      <Tabs
        value={status}
        onValueChange={(value) => {
          setStatus(value as AdminFeedbackStatusFilter);
          setPage(1);
        }}
      >
        <TabsList>
          {STATUS_TABS.map((tab) => (
            <TabsTrigger key={tab.value} value={tab.value} className="gap-1.5">
              {tab.label}
              {counts ? (
                <span className="rounded-full bg-muted px-1.5 text-[0.6875rem] tabular-nums text-muted-foreground">
                  {counts[tab.value]}
                </span>
              ) : null}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={searchInput}
          onChange={(event) => setSearchInput(event.target.value)}
          placeholder="Search reviews, order ref, or customer"
          className="pl-9"
        />
      </div>

      <Card>
        <CardContent className="p-0">
          {feedbackQuery.isPending ? (
            <div className="space-y-2 p-4">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          ) : feedbackQuery.isError ? (
            <div className="p-6 text-sm text-destructive">
              Couldn&apos;t load feedback. Please try again.
            </div>
          ) : !data || data.feedback.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No reviews match this filter.
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Order</TableHead>
                  <TableHead>Brand</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Review</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.feedback.map((review) => (
                  <TableRow key={review.id}>
                    <TableCell>
                      <span className="font-medium text-foreground">
                        {review.customerName}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {new Date(review.createdAt).toLocaleDateString()}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {review.orderReference}
                    </TableCell>
                    <TableCell className="text-sm">{review.brandName}</TableCell>
                    <TableCell>
                      <span className="flex items-center gap-1 text-sm tabular-nums">
                        <Star className="size-3.5 fill-amber-400 text-amber-400" />
                        {review.rating}
                      </span>
                    </TableCell>
                    <TableCell className="max-w-xs">
                      <span className="line-clamp-2 text-sm text-muted-foreground">
                        {review.reviewText ?? "—"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          review.status === "pending" ? "default" : "secondary"
                        }
                      >
                        {STATUS_LABELS[review.status]}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setViewTarget(review)}
                        >
                          View
                        </Button>
                        {review.status !== "hidden" ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setReplyTarget(review)}
                          >
                            Reply
                          </Button>
                        ) : null}
                        <Button
                          size="sm"
                          variant={
                            review.status === "hidden" ? "outline" : "secondary"
                          }
                          disabled={visibilityMutation.isPending}
                          onClick={() => setVisibilityTarget(review)}
                        >
                          {review.status === "hidden" ? "Unhide" : "Hide"}
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {data && data.totalPages > 1 ? (
        <div className="flex items-center justify-between">
          <p className="text-xs text-muted-foreground">
            Page {data.page} of {data.totalPages} · {data.total} review
            {data.total === 1 ? "" : "s"}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={data.page <= 1}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setPage((current) => Math.min(data.totalPages, current + 1))
              }
              disabled={data.page >= data.totalPages}
            >
              Next
            </Button>
          </div>
        </div>
      ) : null}

      <FeedbackReplyDialog
        market={market}
        feedback={viewTarget}
        open={Boolean(viewTarget)}
        allowReply={false}
        onOpenChange={(open) => {
          if (!open) setViewTarget(null);
        }}
      />

      <FeedbackReplyDialog
        market={market}
        feedback={replyTarget}
        open={Boolean(replyTarget)}
        onOpenChange={(open) => {
          if (!open) setReplyTarget(null);
        }}
      />

      <VisibilityConfirmDialog
        feedback={visibilityTarget}
        pending={visibilityMutation.isPending}
        onOpenChange={(open) => {
          if (!open) setVisibilityTarget(null);
        }}
        onConfirm={() => {
          if (!visibilityTarget) return;
          visibilityMutation.mutate(
            {
              id: visibilityTarget.id,
              hidden: visibilityTarget.status !== "hidden",
            },
            {
              onSuccess: () => setVisibilityTarget(null),
              onError: (error) =>
                toast.error(
                  getErrorMessage(error, "Couldn't update review visibility."),
                ),
            },
          );
        }}
      />
    </section>
  );
}

function VisibilityConfirmDialog({
  feedback,
  pending,
  onOpenChange,
  onConfirm,
}: {
  feedback: AdminFeedbackListItemDto | null;
  pending: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  const willHide = feedback?.status !== "hidden";

  return (
    <Dialog open={Boolean(feedback)} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {willHide ? "Hide review?" : "Unhide review?"}
          </DialogTitle>
          <DialogDescription>
            {willHide
              ? "This will remove the review from customer-facing review surfaces and exclude it from public rating calculations."
              : "This will restore the review to customer-facing review surfaces and rating calculations."}
          </DialogDescription>
        </DialogHeader>
        {feedback ? (
          <div className="rounded-md border border-border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
            <p className="font-medium text-foreground">
              {feedback.customerName}
            </p>
            <p className="mt-1 line-clamp-3">
              {feedback.reviewText ?? "No written review."}
            </p>
          </div>
        ) : null}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => onOpenChange(false)}
          >
            Cancel
          </Button>
          <Button type="button" disabled={pending} onClick={onConfirm}>
            {pending
              ? willHide
                ? "Hiding…"
                : "Unhiding…"
              : willHide
                ? "Hide review"
                : "Unhide review"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
