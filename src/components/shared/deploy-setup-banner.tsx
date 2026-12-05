import { AlertTriangle } from "lucide-react";

export function DeploySetupBanner({ message }: { message: string }) {
  return (
    <section
      role="alert"
      className="mb-6 rounded-2xl border-2 border-destructive/40 bg-destructive/5 p-4 sm:p-5"
    >
      <div className="flex gap-3">
        <AlertTriangle
          className="mt-0.5 size-5 shrink-0 text-destructive"
          aria-hidden
        />
        <div className="min-w-0 space-y-2 text-sm">
          <p className="font-semibold text-foreground">
            Database not connected on this deployment
          </p>
          <p className="leading-relaxed text-muted-foreground">{message}</p>
          <ul className="list-inside list-disc space-y-1 text-muted-foreground">
            <li>
              In <strong className="font-medium">Vercel</strong>, set{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                DATABASE_URL
              </code>{" "}
              and{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                APP_ACCESS_PASSWORD
              </code>
              , then redeploy.
            </li>
            <li>
              For Supabase + serverless, prefer the{" "}
              <strong className="font-medium">Session pooler</strong> connection
              (host{" "}
              <code className="rounded bg-muted px-1 py-0.5 text-xs">
                …pooler.supabase.com:5432
              </code>
              ).
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}