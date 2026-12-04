import { redirect } from "next/navigation";

export const instant = false;

/** Old /login URL → password unlock */
export default async function LoginRedirectPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const next = params.next ? `?next=${encodeURIComponent(params.next)}` : "";
  redirect(`/unlock${next}`);
}
