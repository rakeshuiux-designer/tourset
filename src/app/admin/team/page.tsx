import { prisma } from "@/lib/db";
import { requireAdmin } from "@/lib/auth";
import { ROLE_LABELS, STAFF_ROLES } from "@/lib/roles";
import { formatDate } from "@/lib/utils";
import {
  createStaffAction,
  resetStaffPasswordAction,
  toggleStaffActiveAction,
} from "./actions";

export const metadata = { title: "Team" };

export default async function AdminTeamPage({
  searchParams,
}: {
  searchParams: Promise<{ created?: string; reset?: string; error?: string }>;
}) {
  const current = await requireAdmin();
  const [staff, params] = await Promise.all([
    prisma.user.findMany({
      where: { role: { not: "CUSTOMER" } },
      orderBy: { createdAt: "asc" },
    }),
    searchParams,
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Team & roles</h1>
        <p className="mt-1 text-sm text-slate-500">
          Staff accounts for your office. Customers are managed separately under Customers.
        </p>
      </div>

      {params.created ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Staff account created.</p>
      ) : null}
      {params.reset ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Password updated.</p>
      ) : null}
      {params.error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{params.error}</p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
        <section className="card h-fit p-5">
          <h2 className="font-semibold text-slate-900">Add staff member</h2>
          <form action={createStaffAction} className="mt-4 space-y-3">
            <div>
              <label htmlFor="name" className="label">Full name</label>
              <input id="name" name="name" required className="input" />
            </div>
            <div>
              <label htmlFor="email" className="label">Email (login)</label>
              <input id="email" name="email" type="email" required className="input" />
            </div>
            <div>
              <label htmlFor="role" className="label">Role</label>
              <select id="role" name="role" className="input" defaultValue="SALES">
                {STAFF_ROLES.map((role) => (
                  <option key={role} value={role}>
                    {ROLE_LABELS[role]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="password" className="label">Temporary password</label>
              <input id="password" name="password" type="password" minLength={8} required className="input" />
              <p className="mt-1 text-xs text-slate-500">At least 8 characters, with a letter and a number.</p>
            </div>
            <button type="submit" className="btn-primary w-full">Create staff account</button>
          </form>
        </section>

        <section className="card overflow-hidden">
          <h2 className="border-b border-slate-200 px-5 py-4 font-semibold text-slate-900">
            Staff accounts ({staff.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Staff</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Joined</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {staff.map((member) => (
                  <tr key={member.id}>
                    <td>
                      <span className="block font-medium text-slate-900">
                        {member.name}
                        {member.id === current.id ? <span className="ml-1 text-xs text-slate-500">(you)</span> : null}
                      </span>
                      <span className="block text-xs text-slate-500">{member.email}</span>
                    </td>
                    <td>{ROLE_LABELS[member.role] ?? member.role}</td>
                    <td>
                      <span className={`badge ${member.active ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-700"}`}>
                        {member.active ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td className="text-xs text-slate-500">{formatDate(member.createdAt)}</td>
                    <td>
                      <div className="flex flex-col gap-2">
                        {member.id !== current.id ? (
                          <form action={toggleStaffActiveAction}>
                            <input type="hidden" name="id" value={member.id} />
                            <button type="submit" className="btn-outline px-2 py-1 text-xs">
                              {member.active ? "Disable" : "Enable"}
                            </button>
                          </form>
                        ) : null}
                        <form action={resetStaffPasswordAction} className="flex gap-1">
                          <input type="hidden" name="id" value={member.id} />
                          <input
                            name="password"
                            type="password"
                            minLength={8}
                            placeholder="New password"
                            className="input w-32 py-1 text-xs"
                            required
                          />
                          <button type="submit" className="btn-ghost px-2 py-1 text-xs">Reset</button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
}
