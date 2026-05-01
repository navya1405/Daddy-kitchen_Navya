"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import type {
  KdsCompletedRow,
  KdsIncomingOrder,
  KdsActiveOrder,
  KdsQueueOrder,
} from "@/components/kds/kds-mock-data";

import {
  MOCK_ACTIVE,
  MOCK_COMPLETED,
  MOCK_INCOMING,
  MOCK_QUEUE,
} from "@/components/kds/kds-mock-data";

function cloneDeep<T>(value: T): T {
  return structuredClone(value);
}

export type RemoveIncomingPayload = {
  id: string;
  reason?: string;
  notes?: string;
};

export type HandoffCompletedPayload = {
  order: KdsActiveOrder;
  fulfilmentSummary: string;
};

export type KdsWorkspaceContextValue = {
  incoming: KdsIncomingOrder[];
  queue: KdsQueueOrder[];
  active: KdsActiveOrder[];
  completed: KdsCompletedRow[];

  acceptIncoming: (orderId: string) => void;
  removeIncoming: (payload: RemoveIncomingPayload) => void;

  pullNextQueue: () => void;
  pullQueueOrder: (orderId: string) => void;

  completeActive: (payload: HandoffCompletedPayload) => void;

  resetWorkspace: () => void;
};

const KdsWorkspaceContext = createContext<KdsWorkspaceContextValue | null>(
  null,
);

function incomingAsQueue(order: KdsIncomingOrder, sequence: number): KdsQueueOrder {
  return {
    id: `q-${order.displayRef}`,
    displayRef: order.displayRef,
    sequence,
    timing: order.timing,
    channel: order.channel,
    categories: [...order.categories],
    items: order.items.map((entry) => ({ ...entry })),
    waitingSeconds: Math.max(order.receivedMinutesAgo * 60, 30),
  };
}

function queueOrderToActive(order: KdsQueueOrder): KdsActiveOrder {
  return {
    id: `act-${order.displayRef}`,
    displayRef: order.displayRef,
    timing: order.timing,
    channel: order.channel,
    categories: [...order.categories],
    items: order.items.map((entry) => ({ ...entry })),
    elapsedPrepSeconds: order.waitingSeconds,
    urgency:
      order.waitingSeconds >= 110
        ? "red"
        : order.waitingSeconds >= 70
          ? "orange"
          : "green",
  };
}

function resequenceQueue(list: KdsQueueOrder[]) {
  return [...list]
    .sort((a, b) => a.sequence - b.sequence)
    .map((entry, index) => ({ ...entry, sequence: index + 1 }));
}

export function KdsWorkspaceProvider({ children }: { children: ReactNode }) {
  const [incoming, setIncoming] = useState<KdsIncomingOrder[]>(() =>
    cloneDeep(MOCK_INCOMING),
  );
  const [queue, setQueue] = useState<KdsQueueOrder[]>(() => cloneDeep(MOCK_QUEUE));
  const [active, setActive] = useState<KdsActiveOrder[]>(() => cloneDeep(MOCK_ACTIVE));
  const [completed, setCompleted] = useState<KdsCompletedRow[]>(() =>
    cloneDeep(MOCK_COMPLETED),
  );

  const resetWorkspace = useCallback(() => {
    setIncoming(cloneDeep(MOCK_INCOMING));
    setQueue(cloneDeep(MOCK_QUEUE));
    setActive(cloneDeep(MOCK_ACTIVE));
    setCompleted(cloneDeep(MOCK_COMPLETED));
  }, []);

  const acceptIncoming = useCallback((orderId: string) => {
    let accepted: KdsIncomingOrder | undefined;

    setIncoming((prevIncoming) => {
      accepted = prevIncoming.find((o) => o.id === orderId);
      if (!accepted) {
        return prevIncoming;
      }
      return prevIncoming.filter((order) => order.id !== orderId);
    });

    setQueue((prevQueue) => {
      if (!accepted) {
        return prevQueue;
      }
      const nextSeq =
        prevQueue.length > 0
          ? Math.max(...prevQueue.map((q) => q.sequence), 0) + 1
          : 1;
      return [...prevQueue, incomingAsQueue(accepted, nextSeq)];
    });
  }, []);

  const removeIncoming = useCallback((payload: RemoveIncomingPayload) => {
    setIncoming((prev) => prev.filter((o) => o.id !== payload.id));
  }, []);

  const promoteQueueEntry = useCallback((orderId: string) => {
    setQueue((prevQueue) => {
      const candidate = prevQueue.find((order) => order.id === orderId);
      if (!candidate) {
        return prevQueue;
      }
      queueMicrotask(() => {
        setActive((prevActive) => [
          ...prevActive,
          queueOrderToActive(candidate),
        ]);
      });
      const without = prevQueue.filter((order) => order.id !== orderId);
      return resequenceQueue(without);
    });
  }, []);

  const pullNextQueue = useCallback(() => {
    setQueue((prevQueue) => {
      if (prevQueue.length === 0) {
        return prevQueue;
      }
      const sorted = [...prevQueue].sort((a, b) => a.sequence - b.sequence);
      const [, ...tail] = sorted;
      const next = sorted[0];
      if (!next) {
        return prevQueue;
      }
      queueMicrotask(() => {
        setActive((prevActive) => [...prevActive, queueOrderToActive(next)]);
      });
      return resequenceQueue(tail);
    });
  }, []);

  const pullQueueOrder = useCallback((orderId: string) => {
    promoteQueueEntry(orderId);
  }, [promoteQueueEntry]);

  const completeActive = useCallback((payload: HandoffCompletedPayload) => {
    const { order } = payload;
    const elapsed = `${String(Math.floor(order.elapsedPrepSeconds / 60)).padStart(2, "0")}:${String(order.elapsedPrepSeconds % 60).padStart(2, "0")}`;
    const now = new Date();
    const hh = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const row: KdsCompletedRow = {
      id: `done-${order.id}-${Date.now()}`,
      displayRef: order.displayRef,
      itemsSummary: order.items.map((i) => `${i.qty}× ${i.name}`).join(", "),
      fulfilment: payload.fulfilmentSummary,
      acceptedTime: hh,
      readyTime: hh,
      elapsedLabel: elapsed,
    };
    setActive((prev) => prev.filter((o) => o.id !== order.id));
    setCompleted((prev) => [row, ...prev]);
  }, []);

  const value = useMemo<KdsWorkspaceContextValue>(
    () => ({
      incoming,
      queue,
      active,
      completed,
      acceptIncoming,
      removeIncoming,
      pullNextQueue,
      pullQueueOrder,
      completeActive,
      resetWorkspace,
    }),
    [
      incoming,
      queue,
      active,
      completed,
      acceptIncoming,
      removeIncoming,
      pullNextQueue,
      pullQueueOrder,
      completeActive,
      resetWorkspace,
    ],
  );

  return (
    <KdsWorkspaceContext.Provider value={value}>
      {children}
    </KdsWorkspaceContext.Provider>
  );
}

export function useKdsWorkspace() {
  const ctx = useContext(KdsWorkspaceContext);
  if (!ctx) {
    throw new Error(
      "useKdsWorkspace must be used inside KdsWorkspaceProvider.",
    );
  }
  return ctx;
}
