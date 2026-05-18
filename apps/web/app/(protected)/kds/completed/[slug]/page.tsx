import { redirect } from "next/navigation";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function KdsCompletedDetailPage({ params }: PageProps) {
  const { slug } = await params;
  redirect(`/kds/ready/${slug}`);
}
