import { PageHeader } from "@/components/shared/page-header";
import { ContentPanel } from "@/components/shared/content-panel";
import { BackupButton } from "@/components/audit/backup-button";
import { getBackupInfo, listAuditLogs } from "@/lib/data/audit";

export const instant = false;

export default async function AuditPage() {
  const [logs, backup] = await Promise.all([
    listAuditLogs(80),
    getBackupInfo(),
  ]);

  return (
    <>
      <PageHeader
        title="Activity log & backup"
        description="Office changes and backup dates"
      />

      <div className="page-grid">
        <ContentPanel
          title="Activity log"
          description="Recent changes in the app"
          bodyClassName="overflow-x-auto"
        >
          <table className="data-table min-w-[720px]">
            <thead>
              <tr>
                <th className="w-10">#</th>
                <th className="w-24">User</th>
                <th>Action</th>
                <th className="w-36">Record</th>
                <th className="w-36 text-right">Date</th>
              </tr>
            </thead>
            <tbody>
              {logs.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-12 text-center text-muted-foreground"
                  >
                    No activity yet. Changes will appear here.
                  </td>
                </tr>
              ) : (
                logs.map((log, index) => (
                  <tr key={log.id}>
                    <td className="muted tabular-nums">{index + 1}</td>
                    <td className="font-medium">
                      {log.user?.fullName ?? "Admin"}
                    </td>
                    <td className="max-w-md">{log.summary}</td>
                    <td className="muted text-xs">
                      {log.entityType}
                      {log.entityId ? ` · ${log.entityId.slice(0, 8)}` : ""}
                    </td>
                    <td className="muted whitespace-nowrap text-right text-xs">
                      {new Intl.DateTimeFormat("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      }).format(log.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </ContentPanel>

        <ContentPanel
          title="Backup"
          description="Note when you saved office copies"
          bodyClassName="p-5 sm:p-6 lg:sticky lg:top-24"
        >
          <dl className="space-y-3 text-sm">
            <div className="flex justify-between gap-3 border-b border-border/40 pb-3">
              <dt className="text-muted-foreground">Frequency</dt>
              <dd className="font-medium capitalize">{backup.frequency}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-border/40 pb-3">
              <dt className="text-muted-foreground">Time</dt>
              <dd className="font-medium">{backup.time}</dd>
            </div>
            <div className="flex justify-between gap-3 border-b border-border/40 pb-3">
              <dt className="text-muted-foreground">Keep for</dt>
              <dd className="font-medium">{backup.retainDays} days</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-muted-foreground">Last backup</dt>
              <dd className="font-medium text-right">
                {backup.lastBackupAt
                  ? new Intl.DateTimeFormat("en-IN", {
                      day: "2-digit",
                      month: "short",
                      year: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    }).format(backup.lastBackupAt)
                  : "Not yet"}
              </dd>
            </div>
          </dl>
          <div className="mt-6">
            <BackupButton />
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
            After you save copies from Reports (or your usual office backup),
            tap the button to note today&apos;s date here for the record.
          </p>
        </ContentPanel>
      </div>
    </>
  );
}