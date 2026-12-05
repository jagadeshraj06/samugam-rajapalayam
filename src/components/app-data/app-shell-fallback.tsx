import { LoadingBlock } from "@/components/shared/loading-block";

/** Prerender-safe shell (no pathname hooks) while snapshot loads. */
export function AppShellFallback() {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-cream">
      <header
        aria-hidden
        className="sticky top-0 z-50 border-b border-border/60 bg-cream/95 backdrop-blur-md print:hidden"
      >
        <div className="mx-auto h-[4.25rem] max-w-7xl px-4 lg:px-6" />
      </header>
      <main className="app-main mx-auto w-full max-w-7xl flex-1 bg-cream px-4 py-4 md:py-6 lg:px-6 lg:py-8">
        <LoadingBlock />
      </main>
    </div>
  );
}