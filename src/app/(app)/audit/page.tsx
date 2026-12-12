import { PageHeader } from "@/components/shared/page-header";
import { ContentPanel } from "@/components/shared/content-panel";
import { listAuditLogs } from "@/lib/data/audit";

export const instant = false;

export default async function AuditPage() {
  const logs = await listAuditLogs(80);

  return (
    <>
      <PageHeader title="Activity log" />

      <ContentPanel bodyClassName="overflow-x-auto">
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
    </>
  );
}