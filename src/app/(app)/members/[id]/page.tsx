"use client";

import { Suspense } from "react";
import { useParams } from "next/navigation";
import { MemberProfileClient } from "@/components/pages/member-profile-client";
import { LoadingBlock } from "@/components/shared/loading-block";

function MemberProfileRoute() {
  const { id } = useParams<{ id: string }>();
  return <MemberProfileClient memberId={id} />;
}

export default function MemberProfilePage() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <MemberProfileRoute />
    </Suspense>
  );
}