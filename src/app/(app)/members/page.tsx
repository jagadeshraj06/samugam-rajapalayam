"use client";

import { Suspense } from "react";
import { MembersClient } from "@/components/pages/members-client";
import { LoadingBlock } from "@/components/shared/loading-block";

export default function MembersPage() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <MembersClient />
    </Suspense>
  );
}