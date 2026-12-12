import { BrandMark } from "@/components/layout/brand";
import { LoadingBlock } from "@/components/shared/loading-block";

/** Header + skeleton while app snapshot loads (first paint uses same logo as the live shell). */
export function AppLoadingChrome() {
  return (
    <div className="flex min-h-dvh flex-1 flex-col bg-cream">
      <header className="sticky top-0 z-50 border-b border-border/60 bg-cream/95 backdrop-blur-md print:hidden">
        <div className="mx-auto flex max-w-7xl items-center gap-2.5 px-4 py-2.5 lg:px-6">
          <BrandMark className="size-9 rounded-lg" />
          <div className="min-w-0 leading-tight md:hidden">
            <p className="font-tamil truncate text-sm font-semibold text-foreground">
              24 மனை சமூகம்
            </p>
            <p className="text-[11px] text-muted-foreground">Rajapalayam</p>
          </div>
        </div>
      </header>
      <main className="app-main mx-auto w-full max-w-7xl flex-1 bg-cream px-4 py-4 md:px-6 md:py-8">
        <LoadingBlock />
      </main>
    </div>
  );
}