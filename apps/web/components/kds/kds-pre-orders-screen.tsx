"use client";

import {
  MOCK_PREORDER_DAY,
  MOCK_PREORDER_SLOTS,
  formatOrderRef,
} from "@/components/kds/kds-mock-data";

/** Pre-planning view — read-only, teal accents. */

export function KdsPreOrdersScreen() {

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D8CAB5] bg-[#F0E4D4] px-4 py-3 md:px-8">
        <p className="text-sm font-bold text-teal-800">
          {MOCK_PREORDER_DAY.title}
        </p>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <span className="text-muted-foreground">Read-only · Planning view</span>
          <span className="font-bold text-teal-700">
            {MOCK_PREORDER_DAY.bookedCovers} covers booked
          </span>
        </div>
      </div>

      <div className="space-y-6 px-4 py-6 md:px-8 md:py-8">
        <p className="text-xs font-semibold text-teal-700">
          Bites Station overview (filters on other tabs mirror live queue filters)
        </p>
        {MOCK_PREORDER_SLOTS.map((slot) => (
          <section key={slot.label} className="overflow-hidden rounded-2xl shadow-sm">
            <header className="flex flex-wrap items-center justify-between gap-2 bg-[#E9DDCF] px-4 py-2">
              <p className="text-sm font-bold text-teal-700">{slot.label}</p>
              <p className="text-xs text-muted-foreground">
                {slot.coversConfirmed} covers confirmed
              </p>
            </header>
            <div className="flex flex-wrap gap-3 bg-transparent p-3">
              {slot.orders.map((order) => (
                <article
                  key={order.id}
                  className="min-w-[260px] max-w-[300px] flex-1 rounded-xl border bg-white px-4 py-4 shadow-sm"
                  style={{ borderTopWidth: "4px", borderTopColor: "#0f766e" }}
                >
                  <div className="border-b pb-2">
                    <p className="text-base font-bold">
                      {formatOrderRef(order.displayRef)}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {order.customerName}
                    </p>
                  </div>
                  <ul className="mt-3 space-y-1 text-sm">
                    {order.items.map((item) => (
                      <li key={`${order.id}-${item.name}`}>
                        <span className="font-semibold">{item.qty}x</span>{" "}
                        {item.name}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
