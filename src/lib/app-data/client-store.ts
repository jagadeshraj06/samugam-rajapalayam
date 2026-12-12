"use client";

import type { AppSnapshot } from "@/lib/app-data/types";

const STORAGE_KEY = "samugam-app-snapshot-v1";

type Listener = () => void;

function readPersisted(): AppSnapshot | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as AppSnapshot;
  } catch {
    return null;
  }
}

function persist(data: AppSnapshot) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    /* quota — in-memory only */
  }
}

let snapshot: AppSnapshot | null = null;
let bootstrappedFromServer = false;
let loading = false;
let loadError: string | null = null;
let loadPromise: Promise<void> | null = null;
let refreshTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<Listener>();

function emit() {
  listeners.forEach((l) => l());
}

async function fetchSnapshot(): Promise<AppSnapshot> {
  const res = await fetch("/api/app-snapshot", { credentials: "same-origin" });
  if (!res.ok) {
    throw new Error(`Failed to load app data (${res.status})`);
  }
  return (await res.json()) as AppSnapshot;
}

export const appDataStore = {
  getSnapshot(): AppSnapshot | null {
    return snapshot;
  },
  getLoading(): boolean {
    return loading;
  },
  getError(): string | null {
    return loadError;
  },
  subscribe(listener: Listener): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** First paint from server HTML — no network. Once per full page load. */
  bootstrapFromServer(initial: AppSnapshot) {
    if (bootstrappedFromServer) return;
    bootstrappedFromServer = true;
    snapshot = initial;
    loadError = null;
    loading = false;
    persist(initial);
    emit();
  },
  hydrate(initial: AppSnapshot) {
    snapshot = initial;
    loadError = null;
    loading = false;
    persist(initial);
    emit();
  },
  /** If the provider remounts during SPA nav, restore without an API call. */
  restoreFromSessionIfEmpty() {
    if (snapshot) return;
    const persisted = readPersisted();
    if (persisted) {
      snapshot = persisted;
      emit();
    }
  },
  /**
   * Fallback when no server snapshot (should be rare). Never called on normal nav.
   */
  async ensureLoaded(): Promise<void> {
    if (snapshot) return;
    if (loadPromise) return loadPromise;
    loading = true;
    loadError = null;
    emit();
    loadPromise = (async () => {
      try {
        const next = await fetchSnapshot();
        snapshot = next;
        persist(next);
      } catch (e) {
        loadError = e instanceof Error ? e.message : "Failed to load app data";
      } finally {
        loading = false;
        loadPromise = null;
        emit();
      }
    })();
    return loadPromise;
  },
  /** Manual retry — replaces state when done; keeps showing current data while fetching. */
  async reload(): Promise<void> {
    return this.refreshInBackground(true);
  },
  /** Refresh from API without clearing UI (optional force even if snapshot exists). */
  async refreshInBackground(force = false): Promise<void> {
    if (!force && !snapshot) {
      return this.ensureLoaded();
    }
    if (loadPromise) return loadPromise;
    loading = true;
    loadError = null;
    emit();
    const previousProfiles = snapshot?.memberProfiles;
    loadPromise = (async () => {
      try {
        const next = await fetchSnapshot();
        snapshot = {
          ...next,
          memberProfiles: { ...previousProfiles, ...next.memberProfiles },
        };
        persist(snapshot);
      } catch (e) {
        loadError = e instanceof Error ? e.message : "Failed to refresh app data";
      } finally {
        loading = false;
        loadPromise = null;
        emit();
      }
    })();
    return loadPromise;
  },
  setMemberProfile(memberId: string, profile: AppSnapshot["memberProfiles"][string]) {
    if (!snapshot) return;
    snapshot = {
      ...snapshot,
      memberProfiles: { ...snapshot.memberProfiles, [memberId]: profile },
    };
    persist(snapshot);
    emit();
  },
};

/** After saves: coalesce into one background refresh; never clears in-memory state. */
export function scheduleAppDataRefresh(): void {
  if (refreshTimer) return;
  refreshTimer = setTimeout(() => {
    refreshTimer = null;
    void appDataStore.refreshInBackground(true);
  }, 400);
}

/** @deprecated Prefer scheduleAppDataRefresh — kept for explicit await flows */
export async function refreshAppDataClient(): Promise<void> {
  await appDataStore.refreshInBackground(true);
}