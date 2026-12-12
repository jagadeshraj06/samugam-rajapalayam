"use client";

import { useEffect, useState } from "react";
import { appDataStore } from "@/lib/app-data/client-store";
import type { SerializedMemberProfile } from "@/lib/member-profile-serialize";
import { useAppData } from "@/components/app-data/use-app-data";

export function useMemberProfile(memberId: string): {
  profile: SerializedMemberProfile | undefined;
  loading: boolean;
  notFound: boolean;
} {
  const data = useAppData();
  const cached = data.memberProfiles[memberId];
  const [loading, setLoading] = useState(!cached);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (cached) {
      setLoading(false);
      setNotFound(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setNotFound(false);

    void (async () => {
      try {
        const res = await fetch(`/api/members/${memberId}/profile`, {
          credentials: "same-origin",
        });
        if (res.status === 404) {
          if (!cancelled) setNotFound(true);
          return;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const profile = (await res.json()) as SerializedMemberProfile;
        appDataStore.setMemberProfile(memberId, profile);
      } catch (e) {
        console.error("[member profile]", e);
        if (!cancelled) setNotFound(true);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [memberId, cached]);

  const profile = data.memberProfiles[memberId] ?? cached;

  return { profile, loading, notFound };
}