// Items vs Charges & fees split shown under a Total Revenue figure, mirroring
// the outlet-admin Sales Report. The grand total = items + charges & fees.
export function RevenueBreakdown({
  itemsMinor,
  additionalChargesMinor,
  format,
}: {
  itemsMinor: number;
  additionalChargesMinor: number;
  format: (amountMinor: number) => string;
}) {
  return (
    <div className="space-y-0.5 text-[0.6875rem] text-muted-foreground">
      <div className="flex items-center justify-between gap-3">
        <span>Items</span>
        <span className="tabular-nums">{format(itemsMinor)}</span>
      </div>
      <div className="flex items-center justify-between gap-3">
        <span>Charges &amp; fees</span>
        <span className="tabular-nums">{format(additionalChargesMinor)}</span>
      </div>
    </div>
  );
}
