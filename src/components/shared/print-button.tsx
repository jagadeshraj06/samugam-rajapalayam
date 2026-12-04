"use client";

import { Button } from "@/components/ui/button";

export function PrintButton({ label = "Print A4" }: { label?: string }) {
  return (
    <Button
      type="button"
      variant="yellow"
      size="pill"
      className="print:hidden"
      onClick={() => window.print()}
    >
      {label}
    </Button>
  );
}
