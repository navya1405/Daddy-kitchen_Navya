type StatAccent = "primary" | "success";

const SAMPLE_STATS: Array<{
  label: string;
  value: string;
  hint: string;
  accent?: StatAccent;
}> = [
  { label: "Total Revenue", value: "£284,120", hint: "This month" },
  { label: "Total Orders", value: "18,440", hint: "Across all outlets" },
  {
    label: "Active Restaurants",
    value: "3",
    hint: "UK: 2  India: 1",
    accent: "primary",
  },
  { label: "Active Users", value: "1,284", hint: "Customers online now" },
  {
    label: "Avg Rating",
    value: "4.6 / 5",
    hint: "1,240 reviews",
    accent: "success",
  },
];

const SAMPLE_RESTAURANTS = [
  {
    name: "Canary Wharf",
    location: "London, UK",
    orders: "2,847",
    revenue: "£48,120",
    rating: "4.6",
  },
  {
    name: "Wimbledon",
    location: "London, UK",
    orders: "1,920",
    revenue: "£32,400",
    rating: "4.4",
  },
  {
    name: "Kochi Central",
    location: "Kerala, India",
    orders: "3,210",
    revenue: "₹4,82,000",
    rating: "4.8",
  },
];

const SAMPLE_REVENUE = [
  { month: "Oct", value: "£180k", height: 45 },
  { month: "Nov", value: "£220k", height: 55 },
  { month: "Dec", value: "£280k", height: 70 },
  { month: "Jan", value: "£260k", height: 65 },
  { month: "Feb", value: "£320k", height: 80 },
  { month: "Mar", value: "£380k", height: 95, active: true },
];

export function SuperadminOverview() {
  return (
    <div className="space-y-6">
      {/* Platform Overview heading + stats */}
      <section>
        <h2 className="text-xl font-bold text-foreground sm:text-2xl">
          Platform Overview
        </h2>
        <p className="text-[13px] text-muted-foreground mt-1">
          All restaurants · UK &amp; India · Live data
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {SAMPLE_STATS.map((stat) => {
            const accentClass =
              stat.accent === "primary"
                ? "before:bg-primary"
                : stat.accent === "success"
                  ? "before:bg-success"
                  : "";
            const valueClass =
              stat.accent === "primary"
                ? "text-primary"
                : stat.accent === "success"
                  ? "text-success"
                  : "text-foreground";

            return (
              <div
                key={stat.label}
                className={
                  stat.accent
                    ? `relative overflow-hidden rounded-lg bg-card p-4 shadow-[0_2px_8px_0_rgba(31,31,31,0.06)] sm:p-5 before:absolute before:left-0 before:top-0 before:h-full before:w-1 ${accentClass}`
                    : "rounded-lg bg-card p-4 shadow-[0_2px_8px_0_rgba(31,31,31,0.06)] sm:p-5"
                }
              >
                <p className="text-[11px] font-medium text-muted-foreground">
                  {stat.label}
                </p>
                <p
                  className={`mt-2 text-2xl font-bold leading-none sm:text-[26px] ${valueClass}`}
                >
                  {stat.value}
                </p>
                <p className="mt-3 text-[11px] text-muted-foreground">
                  {stat.hint}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Restaurant Performance */}
      <section className="rounded-lg bg-card shadow-[0_2px_8px_0_rgba(31,31,31,0.06)] overflow-hidden">
        <div className="px-4 py-4 sm:px-6">
          <h3 className="text-[15px] font-semibold text-foreground">
            Restaurant Performance
          </h3>
        </div>
        <div className="grid gap-px bg-border/70 md:hidden">
          {SAMPLE_RESTAURANTS.map((restaurant, idx) => (
            <article
              key={restaurant.name}
              className={idx % 2 === 0 ? "bg-surface-cool p-4" : "bg-card p-4"}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-foreground">
                    {restaurant.name}
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {restaurant.location}
                  </p>
                </div>
                <span className="inline-flex rounded-md border border-success bg-success/10 px-2.5 py-0.5 text-[10px] font-semibold text-success">
                  Live
                </span>
              </div>
              <dl className="mt-4 grid grid-cols-3 gap-3">
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Orders
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-foreground">
                    {restaurant.orders}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Revenue
                  </dt>
                  <dd className="mt-1 text-sm font-semibold text-foreground">
                    {restaurant.revenue}
                  </dd>
                </div>
                <div>
                  <dt className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">
                    Rating
                  </dt>
                  <dd className="mt-1 text-sm font-bold text-warning">
                    {restaurant.rating}
                  </dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[760px] text-sm">
            <thead className="bg-surface-warm">
              <tr className="text-left text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-6 py-2.5">Restaurant</th>
                <th className="px-6 py-2.5">Location</th>
                <th className="px-6 py-2.5">Orders</th>
                <th className="px-6 py-2.5">Revenue</th>
                <th className="px-6 py-2.5">Rating</th>
                <th className="px-6 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody>
              {SAMPLE_RESTAURANTS.map((r, idx) => (
                <tr
                  key={r.name}
                  className={idx % 2 === 0 ? "bg-surface-cool" : "bg-card"}
                >
                  <td className="px-6 py-5">
                    <p className="text-[13px] font-bold text-foreground">
                      {r.name}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {r.location}
                    </p>
                  </td>
                  <td className="px-6 py-5 text-[13px] text-muted-foreground">
                    {r.location}
                  </td>
                  <td className="px-6 py-5 text-[13px] font-semibold text-foreground">
                    {r.orders}
                  </td>
                  <td className="px-6 py-5 text-[13px] font-semibold text-foreground">
                    {r.revenue}
                  </td>
                  <td className="px-6 py-5 text-[13px] font-bold text-warning">
                    {r.rating}
                  </td>
                  <td className="px-6 py-5">
                    <span className="inline-flex rounded-md border border-success bg-success/10 px-2.5 py-0.5 text-[10px] font-semibold text-success">
                      Live
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Revenue Trend */}
      <section className="rounded-lg bg-card p-4 shadow-[0_2px_8px_0_rgba(31,31,31,0.06)] sm:p-5">
        <h3 className="text-sm font-semibold text-foreground">
          Revenue Trend — Last 6 Months
        </h3>
        <div className="mt-6 grid h-64 grid-cols-3 items-end gap-3 sm:grid-cols-6 sm:gap-4">
          {SAMPLE_REVENUE.map((bar) => (
            <div
              key={bar.month}
              className="flex flex-col items-center justify-end h-full"
            >
              <span className="mb-1 text-[10px] font-semibold text-foreground sm:text-[11px]">
                {bar.value}
              </span>
              <div
                className={
                  bar.active
                    ? "w-full max-w-10 rounded bg-primary sm:max-w-none"
                    : "w-full max-w-10 rounded bg-surface-warm sm:max-w-none"
                }
                style={{ height: `${bar.height}%` }}
              />
              <span className="mt-2 text-[10px] text-muted-foreground sm:text-[11px]">
                {bar.month}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
