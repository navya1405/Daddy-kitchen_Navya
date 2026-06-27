import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";

// Revalidation must run per-request and never be statically optimized.
export const dynamic = "force-dynamic";

/**
 * Tags the API is allowed to bust. Public server fetches in
 * `lib/public-api.ts` attach these (plus `:<outletCode>` variants), so we
 * accept either the base tag or any `base:suffix` form.
 */
const ALLOWED_TAG_PREFIXES = [
  "public-catalog",
  "public-preorder",
  "public-outlets",
] as const;

const bodySchema = z.object({
  tags: z.array(z.string().min(1).max(200)).min(1).max(50),
});

function isAllowedTag(tag: string): boolean {
  return ALLOWED_TAG_PREFIXES.some(
    (prefix) => tag === prefix || tag.startsWith(`${prefix}:`),
  );
}

export async function POST(request: Request): Promise<NextResponse> {
  const secret = process.env.REVALIDATE_SECRET;
  if (secret && request.headers.get("x-revalidate-secret") !== secret) {
    return NextResponse.json(
      { error: { code: "unauthorized" } },
      { status: 401 },
    );
  }

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: "invalid_json" } },
      { status: 400 },
    );
  }

  const parsed = bodySchema.safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "invalid_body" } },
      { status: 400 },
    );
  }

  const tags = Array.from(new Set(parsed.data.tags)).filter(isAllowedTag);
  for (const tag of tags) {
    // "max" marks the tag stale and serves stale-while-revalidate on the next
    // visit (Next 16 requires a cache-life profile here).
    revalidateTag(tag, "max");
  }

  return NextResponse.json({
    data: { revalidated: true, tags },
  });
}
