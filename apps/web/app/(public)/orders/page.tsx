import { formatMoney } from "@/lib/money";

const STATIC_ORDERS = [
  {
    id: "demo-1",
    orderNumber: "DK-482193",
    outlet: "London Central",
    summary: "Delivery · Lunch slot",
    meta: "Tue 22 Apr · 12:40 · UPI · 3 items",
    totalMinor: 2499,
    currency: "GBP",
  },
  {
    id: "demo-2",
    orderNumber: "DK-771044",
    outlet: "London Central",
    summary: "Pre order · Collect at restaurant",
    meta: "Mon 21 Apr · 17:20 · Card · 2 items",
    totalMinor: 1899,
    currency: "GBP",
  },
  {
    id: "demo-3",
    orderNumber: "DK-903112",
    outlet: "London Central",
    summary: "Dine in",
    meta: "Sun 20 Apr · 19:05 · Paid at table · 4 items",
    totalMinor: 4200,
    currency: "GBP",
  },
] as const;

export default function OrdersHubPage() {
  const locale = "en-GB";

  return (
    <div className="mx-auto w-full max-w-lg px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Orders
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Your orders</h1>
        <p className="text-sm text-muted-foreground">
          Static demo list only. No auth, no live tracking, no API calls.
        </p>
      </header>

      <ul className="mt-6 space-y-3">
        {STATIC_ORDERS.map((order) => (
          <li
            key={order.id}
            className="rounded-2xl border border-orange-100 bg-card p-4 shadow-xs sm:p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-[0.67rem] font-bold uppercase tracking-[0.18em] text-primary">
                  {order.orderNumber}
                </p>
                <p className="mt-1 font-bold text-orange-950">{order.outlet}</p>
                <p className="mt-1 text-sm text-muted-foreground">{order.summary}</p>
                <p className="mt-2 text-xs text-muted-foreground">{order.meta}</p>
              </div>
              <p className="text-lg font-extrabold text-primary">
                {formatMoney(order.totalMinor, order.currency, locale)}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
