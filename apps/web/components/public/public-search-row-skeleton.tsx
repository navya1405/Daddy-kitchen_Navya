/** Placeholder height while `PublicSearchRow` resolves search params (Suspense). */
export function PublicSearchRowSkeleton() {
  return (
    <div
      className="min-h-[7.75rem] bg-background px-4 pb-4 pt-0.5 sm:px-6"
      aria-hidden
    >
      <div className="mx-auto max-w-6xl min-h-[7rem] rounded-2xl bg-background" />
    </div>
  );
}
