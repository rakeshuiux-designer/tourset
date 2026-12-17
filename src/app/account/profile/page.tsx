import { requireUser } from "@/lib/auth";
import { changePasswordAction, updateProfileAction } from "../actions";

export const metadata = { title: "Profile" };

export default async function AccountProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; password?: string; error?: string }>;
}) {
  const [user, params] = await Promise.all([requireUser(), searchParams]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Profile</h1>
        <p className="mt-1 text-sm text-slate-500">Your account details and password.</p>
      </div>

      {params.saved ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Profile updated.</p>
      ) : null}
      {params.password ? (
        <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Password changed.</p>
      ) : null}
      {params.error ? (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{params.error}</p>
      ) : null}

      <section className="card p-5">
        <h2 className="font-semibold text-slate-900">Personal details</h2>
        <form action={updateProfileAction} className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className="label">Full name</label>
            <input id="name" name="name" defaultValue={user.name} required className="input" />
          </div>
          <div>
            <label htmlFor="phone" className="label">Phone</label>
            <input id="phone" name="phone" defaultValue={user.phone ?? ""} className="input" />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="email" className="label">Email</label>
            <input id="email" value={user.email} readOnly disabled className="input bg-slate-50" />
            <p className="mt-1 text-xs text-slate-500">Contact support to change your email.</p>
          </div>
          <div className="sm:col-span-2 flex justify-end">
            <button type="submit" className="btn-primary">Save details</button>
          </div>
        </form>
      </section>

      <section className="card p-5">
        <h2 className="font-semibold text-slate-900">Change password</h2>
        <form action={changePasswordAction} className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="currentPassword" className="label">Current password</label>
            <input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required className="input" />
          </div>
          <div>
            <label htmlFor="newPassword" className="label">New password</label>
            <input id="newPassword" name="newPassword" type="password" autoComplete="new-password" required minLength={8} className="input" />
          </div>
          <div>
            <label htmlFor="confirmPassword" className="label">Confirm new password</label>
            <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required minLength={8} className="input" />
          </div>
          <div className="sm:col-span-3 flex justify-end">
            <button type="submit" className="btn-primary">Update password</button>
          </div>
        </form>
      </section>
    </div>
  );
}
