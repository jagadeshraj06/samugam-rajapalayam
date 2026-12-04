import { AppShell } from "@/components/app-data/app-shell";
import { getAppSnapshot } from "@/lib/app-data/build-snapshot";

export async function AppShellWithSnapshot({
  children,
}: {
  children: React.ReactNode;
}) {
  const initialSnapshot = await getAppSnapshot();
  return <AppShell initialSnapshot={initialSnapshot}>{children}</AppShell>;
}