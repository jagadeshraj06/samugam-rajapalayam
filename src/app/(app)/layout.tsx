import { Suspense } from "react";
import { AppShellFallback } from "@/components/app-data/app-shell-fallback";
import { AppShellWithSnapshot } from "./app-shell-with-snapshot";

/** Snapshot + DB run at request time; client nav then uses in-memory state. */
export const instant = false;

export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={<AppShellFallback />}>
      <AppShellWithSnapshot>{children}</AppShellWithSnapshot>
    </Suspense>
  );
}