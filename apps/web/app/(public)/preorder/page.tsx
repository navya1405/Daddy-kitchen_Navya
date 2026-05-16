import { redirect } from "next/navigation";

type PreorderPageProps = {
  searchParams: Promise<{ date?: string; slot?: string; q?: string }>;
};

export default async function PreorderPage({ searchParams }: PreorderPageProps) {
  const raw = await searchParams;
  const params = new URLSearchParams();
  if (raw.date) params.set("date", raw.date);
  if (raw.slot) params.set("slot", raw.slot);
  if (raw.q) params.set("q", raw.q);
  params.set("mode", "preorder");
  redirect(`/?${params.toString()}`);
}
