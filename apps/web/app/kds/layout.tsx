import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "KDS Shell | Daddy's Cloud Kitchen",
  description: "Basic kitchen display shell for frontend screen work.",
};

export default function KdsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="border-b border-border bg-card/80 backdrop-blur">
        <div className="mx-auto flex w-full max-w-[110rem] items-center justify-between px-5 py-4 md:px-8 lg:px-12">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary">
              Kitchen Display System
            </p>
            <h1 className="text-lg font-semibold text-foreground">KDS Shell</h1>
          </div>
          <span className="rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
            Unprotected for now
          </span>
        </div>
      </div>
      {children}
    </div>
  );
}
