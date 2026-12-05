"use client";

import { useEffect } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  const hint =
    error.message?.includes("DATABASE_URL") ||
    error.message?.includes("connect") ||
    error.message?.includes("ENOTFOUND")
      ? "Check DATABASE_URL and APP_ACCESS_PASSWORD in Vercel, use Supabase’s pooler URL, then redeploy."
      : "Try again. If this keeps happening, check the Vercel function logs.";

  return (
    <div className="bento mx-auto max-w-lg p-6 sm:p-8">
      <h1 className="text-xl font-bold">Something went wrong</h1>
      <p className="mt-2 text-sm text-muted-foreground">{hint}</p>
      <div className="mt-5 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => reset()}
          className={cn(buttonVariants({ variant: "yellow", size: "pill" }))}
        >
          Try again
        </button>
        <a
          href="/api/health"
          className={cn(buttonVariants({ variant: "outline", size: "pill" }))}
        >
          Check /api/health
        </a>
      </div>
    </div>
  );
}