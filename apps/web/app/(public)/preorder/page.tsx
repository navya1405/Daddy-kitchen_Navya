import { redirect } from "next/navigation";

type PreorderPageProps = {
  searchParams: Promise<{ q?: string }>;
};

export default async function PreorderPage({
  searchParams,
}: PreorderPageProps) {
  const raw = await searchParams;
  const params = new URLSearchParams();
  if (raw.q) params.set("q", raw.q);
  params.set("mode", "preorder");
  redirect(`/?${params.toString()}`);
}
