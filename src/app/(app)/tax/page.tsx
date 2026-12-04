"use client";

import { Suspense } from "react";
import { TaxClient } from "@/components/pages/tax-client";
import { LoadingBlock } from "@/components/shared/loading-block";

export default function TaxPage() {
  return (
    <Suspense fallback={<LoadingBlock />}>
      <TaxClient />
    </Suspense>
  );
}