"use client";

import { deletePackageAction } from "@/app/admin/packages/actions";

export function DeletePackageButton({ id }: { id: string }) {
  return (
    <form
      action={deletePackageAction}
      onSubmit={(event) => {
        if (!confirm("Delete this package? This cannot be undone.")) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="btn-danger">
        Delete package
      </button>
    </form>
  );
}
