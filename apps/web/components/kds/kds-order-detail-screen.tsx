"use client";

import Link from "next/link";
import { ArrowLeftIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

import {
  formatOrderRef,
  slugFromDisplayRef,
} from "@/components/kds/kds-mock-data";
import { KDS_BASE_PATH } from "@/components/kds/kds-routes";

import { ChannelPill, TimingPill } from "@/components/kds/kds-tags";

import { formatDuration, useLiveSeconds } from "@/components/kds/kds-live-clock";

import { useKdsWorkspace } from "@/components/kds/kds-workspace-context";

type KdsOrderDetailScreenProps = {
  slug: string;
};

export function KdsOrderDetailScreen({ slug }: KdsOrderDetailScreenProps) {
  const { active } = useKdsWorkspace();
  const order = active.find(
    (entry) => slugFromDisplayRef(entry.displayRef) === slug.toLowerCase(),
  );
  const live = useLiveSeconds(order?.elapsedPrepSeconds ?? 0);

  if (!order) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 bg-zinc-800 px-4 text-white">
        <p className="text-center text-sm text-zinc-200">
          No active ticket matches this code. It may have already been handed
          off.
        </p>
        <Button asChild variant="secondary">
          <Link href={`${KDS_BASE_PATH}/active`}>Back to Active</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-6rem)] bg-zinc-800 px-4 py-6 text-foreground md:px-10">
      <div className="relative mx-auto max-w-5xl rounded-3xl border-2 border-primary bg-white p-6 shadow-xl md:p-10">
        <Button
          asChild
          className="absolute top-4 right-4 rounded-lg border-[#E8DCC9] bg-[#F5EFE3]"
          size="icon"
          variant="outline"
        >
          <Link href={`${KDS_BASE_PATH}/active`} aria-label="Close detail">
            <XIcon className="size-4" />
          </Link>
        </Button>

        <header className="flex flex-wrap items-start justify-between gap-4 border-b pb-4">
          <div>
            <p className="text-2xl font-bold">
              {formatOrderRef(order.displayRef)}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <TimingPill timing={order.timing} />
              <ChannelPill channel={order.channel} />
              {order.amendedBadge ? (
                <span className="rounded-full bg-violet-600 px-2.5 py-0.5 text-xs font-semibold text-white">
                  AMENDED
                </span>
              ) : null}
            </div>
          </div>
          <div className="text-right">
            <p className="text-4xl font-bold tabular-nums text-primary">
              {formatDuration(live)}
            </p>
            <p className="text-xs font-medium text-muted-foreground">elapsed</p>
          </div>
        </header>

        <div className="mt-6 grid gap-6 lg:grid-cols-2">
          <div className="space-y-4">
            <section>
              <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
                Items
              </p>
              <div className="mt-2 space-y-3">
                {order.items.map((line) => (
                  <div
                    key={`${order.id}-${line.name}`}
                    className={
                      line.amended
                        ? "rounded-xl border-2 border-violet-500 bg-violet-50 px-4 py-3"
                        : "rounded-xl bg-[#F8F3EB] px-4 py-3"
                    }
                  >
                    <p
                      className={
                        line.amended ? "font-bold text-violet-800" : "font-bold"
                      }
                    >
                      {line.qty}x {line.name}
                    </p>
                    {line.note ? (
                      <p className="mt-1 text-xs text-muted-foreground">
                        {line.note}
                      </p>
                    ) : null}
                    {line.amended ? (
                      <p className="mt-1 text-xs font-semibold text-violet-700">
                        ↑ {line.amended.label} — was: {line.amended.was}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-primary/40 bg-orange-50/80 px-4 py-4 text-sm leading-relaxed text-orange-950">
              <p className="text-[11px] font-bold tracking-[0.2em] uppercase text-orange-950/70">
                Special instructions
              </p>
              <p className="mt-2 font-medium">
                {order.specialInstructions ??
                  "No additional guest notes on this ticket."}
              </p>
            </section>
          </div>

          <div className="space-y-4">
            <section className="rounded-xl bg-[#F8F3EB] p-4">
              <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
                Fulfillment
              </p>
              <dl className="mt-3 grid gap-2 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">Type</dt>
                  <dd className="font-semibold">
                    {order.fulfilmentDetail?.typeLabel ?? order.channel}
                  </dd>
                </div>
                {order.fulfilmentDetail?.table ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Table</dt>
                    <dd className="font-semibold">
                      {order.fulfilmentDetail.table}
                    </dd>
                  </div>
                ) : null}
                {order.fulfilmentDetail?.guests ? (
                  <div className="flex justify-between gap-3">
                    <dt className="text-muted-foreground">Guests</dt>
                    <dd className="font-semibold">
                      {order.fulfilmentDetail.guests}
                    </dd>
                  </div>
                ) : null}
              </dl>
            </section>

            <section className="rounded-xl bg-[#F8F3EB] p-4">
              <p className="text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase">
                Amendment history
              </p>
              <ul className="mt-3 space-y-2 text-sm">
                {(order.amendmentHistory ?? [
                  {
                    time: "—",
                    text: "No amendments logged yet.",
                    tone: "muted" as const,
                  },
                ]).map((entry) => (
                  <li
                    key={`${entry.time}-${entry.text}`}
                    className={
                      entry.tone === "purple"
                        ? "text-violet-700"
                        : "text-muted-foreground"
                    }
                  >
                    <span className="font-bold text-foreground">
                      {entry.time}
                    </span>{" "}
                    {entry.text}
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-end gap-3">
          <Button asChild variant="outline" className="rounded-xl">
            <Link href={`${KDS_BASE_PATH}/active`}>
              <ArrowLeftIcon className="mr-2 size-4" />
              Back to board
            </Link>
          </Button>
          <Button asChild className="rounded-xl px-10 py-7 text-lg font-bold">
            <Link href={`${KDS_BASE_PATH}/active`}>Mark Ready ✓</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}