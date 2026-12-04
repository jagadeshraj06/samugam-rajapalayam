import { PageHeader } from "@/components/shared/page-header";

export const instant = false;

export default function UsersPage() {
  return (
    <div>
      <PageHeader
        title="Users"
        description="Who can do what in the office"
      />
      <section className="bento p-6">
        <h2 className="text-lg font-semibold">Access</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          Everyone who opens the app uses the same community unlock password
          shared by the office. Named logins for Super Admin, Admin and Viewer
          can be added later; until then, anyone who unlocks the app can work
          with members, tax and reports.
        </p>
        <ul className="mt-5 space-y-2 text-sm">
          <li>
            <span className="font-semibold">Super Admin</span> — settings, users,
            backup
          </li>
          <li>
            <span className="font-semibold">Admin</span> — members, tax, rent,
            ledger, loans, festivals
          </li>
          <li>
            <span className="font-semibold">Viewer</span> — read-only reports
          </li>
        </ul>
      </section>
    </div>
  );
}
