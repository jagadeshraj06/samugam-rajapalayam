import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

const LOGO_SRC = "/community-logo.jpg";

export function BrandMark({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "relative size-10 shrink-0 overflow-hidden rounded-xl bg-brand-yellow ring-1 ring-border/40",
        className
      )}
    >
      <Image
        src={LOGO_SRC}
        alt="24 மனை தெலுங்கு செட்டியார் சமூகம்"
        width={80}
        height={80}
        className="size-full object-cover"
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
