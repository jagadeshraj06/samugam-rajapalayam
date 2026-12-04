import { BrandLockup } from "@/components/layout/brand";
import { UnlockForm } from "@/components/auth/unlock-form";

export const instant = false;

export default async function UnlockPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;

  return (
    <div className="relative flex min-h-dvh flex-1 flex-col bg-cream">
      <div
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_#fae90033,_transparent_55%),radial-gradient(ellipse_at_bottom_right,_#7a130b18,_transparent_45%)]"
        aria-hidden
      />
      <div className="relative mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-10">
        <div className="mb-8">
          <BrandLockup href="/unlock" />
        </div>

        <div className="bento p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight">Unlock</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Enter the community app password to continue. No sign-up needed.
          </p>

          <div className="mt-6">
            <UnlockForm nextPath={params.next || "/"} />
          </div>
        </div>
      </div>
    </div>
  );
}
