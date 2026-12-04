"use client";

import { useRef, useSyncExternalStore } from "react";
import { AppDataContext } from "@/components/app-data/app-data-context";
import { LoadingBlock } from "@/components/shared/loading-block";
import { appDataStore } from "@/lib/app-data/client-store";
import type { AppSnapshot } from "@/lib/app-data/types";
import { Button } from "@/components/ui/button";

export function AppDataProvider({
  children,
  initialSnapshot,
}: {
  children: React.ReactNode;
  initialSnapshot: AppSnapshot;
}) {
  const booted = useRef(false);
  if (!booted.current) {
    booted.current = true;
    appDataStore.restoreFromSessionIfEmpty();
    appDataStore.bootstrapFromServer(initialSnapshot);
  }

  const fromStore = useSyncExternalStore(
    appDataStore.subscribe,
    () => appDataStore.getSnapshot(),
    () => initialSnapshot
  );
  const loading = useSyncExternalStore(
    appDataStore.subscribe,
    () => appDataStore.getLoading(),
    () => false
  );
  const error = useSyncExternalStore(
    appDataStore.subscribe,
    () => appDataStore.getError(),
    () => null
  );

  const data = fromStore ?? initialSnapshot;

  if (error && !data) {
    return (
      <div className="flex flex-col items-center gap-4 py-16 text-center">
        <p className="text-sm text-maroon">{error}</p>
        <Button
          type="button"
          variant="outline"
          onClick={() => appDataStore.reload()}
        >
          Retry
        </Button>
      </div>
    );
  }

  if (!data) {
    return <LoadingBlock />;
  }

  return (
    <AppDataContext.Provider value={data}>{children}</AppDataContext.Provider>
  );
}