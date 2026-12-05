"use client";

import { AppDataProvider } from "@/components/app-data/app-data-provider";
import { AppHeader } from "@/components/layout/app-header";
import { MobileTabBar } from "@/components/layout/mobile-tab-bar";
import { DeploySetupBanner } from "@/components/shared/deploy-setup-banner";
import { PageShell } from "@/components/shared/page-shell";
import { LOCAL_ADMIN_USER } from "@/lib/auth-shared";
import type { AppSnapshot } from "@/lib/app-data/types";

export function AppShell({
  children,
  initialSnapshot,
  bootstrapError,
}: {
  children: React.ReactNode;
  initialSnapshot: AppSnapshot;
  bootstrapError?: string;
}) {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-cream">
      <AppHeader user={LOCAL_ADMIN_USER} />
      <main className="app-main relative z-0 mx-auto w-full max-w-7xl flex-1 overflow-x-hidden bg-cream px-4 py-4 md:px-4 md:py-6 lg:px-6 lg:py-8">
        <AppDataProvider initialSnapshot={initialSnapshot}>
          {bootstrapError ? <DeploySetupBanner message={bootstrapError} /> : null}
          <PageShell>{children}</PageShell>
        </AppDataProvider>
      </main>
      <MobileTabBar />
    </div>
  );
}