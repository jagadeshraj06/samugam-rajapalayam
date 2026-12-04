"use client";

import { AppDataProvider } from "@/components/app-data/app-data-provider";
import { AppHeader } from "@/components/layout/app-header";
import { PageShell } from "@/components/shared/page-shell";
import { LOCAL_ADMIN_USER } from "@/lib/auth-shared";
import type { AppSnapshot } from "@/lib/app-data/types";

export function AppShell({
  children,
  initialSnapshot,
}: {
  children: React.ReactNode;
  initialSnapshot: AppSnapshot;
}) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-cream">
      <AppHeader user={LOCAL_ADMIN_USER} />
      <main className="relative z-0 mx-auto w-full max-w-7xl flex-1 overflow-x-hidden bg-cream px-4 py-6 lg:px-6 lg:py-8">
        <AppDataProvider initialSnapshot={initialSnapshot}>
          <PageShell>{children}</PageShell>
        </AppDataProvider>
      </main>
    </div>
  );
}