import { connection } from "next/server";
import { AppShell } from "@/components/app-data/app-shell";
import { emptyAppSnapshot } from "@/lib/app-data/empty-snapshot";
import { getAppSnapshot } from "@/lib/app-data/build-snapshot";
import { describeDatabaseError } from "@/lib/db-error-message";

function isPrerenderAbort(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.message.includes("prerender") ||
      error.message.includes("`connection()`"))
  );
}

export async function AppShellWithSnapshot({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();

  let initialSnapshot = emptyAppSnapshot();
  let bootstrapError: string | undefined;

  try {
    initialSnapshot = await getAppSnapshot();
  } catch (e) {
    if (isPrerenderAbort(e)) throw e;
    console.error("[app] snapshot bootstrap failed", e);
    bootstrapError = describeDatabaseError(e);
  }

  return (
    <AppShell initialSnapshot={initialSnapshot} bootstrapError={bootstrapError}>
      {children}
    </AppShell>
  );
}