import Image from "next/image";
import Link from "next/link";
import { COMMUNITY_LOGO_PATH } from "@/lib/brand-logo";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative size-10 shrink-0 overflow-hidden rounded-xl bg-white ring-1 ring-border/40",
        className
      )}
    >
      <Image
        src={COMMUNITY_LOGO_PATH}
        alt="24 மனை தெலுங்கு செட்டியார் சமூகம்"
        width={1024}
        height={682}
        unoptimized
        className="size-full object-contain p-0.5"
        priority
      />
    </div>
  );
}

export function BrandLockup({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex min-w-0 items-center gap-3">
      <BrandMark />
      <div className="min-w-0 leading-tight">
        <p className="font-tamil truncate text-sm font-semibold text-foreground sm:text-base">
          24 மனை தெலுங்கு செட்டியார் சமூகம்
        </p>
        <p className="font-tamil text-xs text-muted-foreground">ராஜபாளையம்</p>
      </div>
    </Link>
  );
}
