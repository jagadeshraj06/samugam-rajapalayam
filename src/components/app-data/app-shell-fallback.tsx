import { AppLoadingChrome } from "@/components/app-data/app-loading-chrome";

/** Prerender-safe shell (no pathname hooks) while snapshot loads. */
export function AppShellFallback() {
  return <AppLoadingChrome />;
}