import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Operator-facing tips on Settings (no CLI or file-path instructions). */
export function DataImportGuide() {
  return (
    <section className="bento h-fit p-5 sm:p-6">
      <h2 className="text-lg font-semibold">Daily use & copies</h2>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Enter members, tax, receipts, ledger, loans, festivals and rent here
        after go-live. Your team does not need any special tools — only this
        app and a normal browser.
      </p>
      <ul className="mt-4 space-y-2.5 text-sm leading-relaxed">
        <li>
          <span className="font-medium">Save your work</span> — use{" "}
          <strong>Reports</strong> to download register, tax, cashbook, and
          other lists whenever you want a copy for the office files.
        </li>
        <li>
          <span className="font-medium">Death fund</span> — amount is set above;
          it applies when you record a member as deceased on their profile.
        </li>
        <li>
          <span className="font-medium">Activity</span> — important changes are
          listed under <strong>Activity log</strong> in the menu.
        </li>
      </ul>
      <Link
        href="/reports"
        className={cn(
          buttonVariants({ variant: "outline", size: "pill" }),
          "mt-5 inline-flex min-h-11 w-full justify-center"
        )}
      >
        Open Reports & downloads
      </Link>
    </section>
  );
}