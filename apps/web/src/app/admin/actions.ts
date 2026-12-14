"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requirePlatformAdmin } from "@/lib/admin";
import { callWorker, errorQuery } from "@/lib/worker";
import { controlFromForm, controlLanding, safeBack } from "@/lib/admin-control";

/**
 * Every button on the operator console posts here.
 *
 * The worker performs the op — it holds the service role, and checks
 * `platform_admins` again before it does anything — and its sentence about
 * what happened comes back through the URL, the only channel an action that
 * redirects has.
 */
export async function adminControl(formData: FormData): Promise<void> {
  const admin = await requirePlatformAdmin();
  const back = safeBack(formData.get("back"));
  const control = controlFromForm(formData);
  if (!control) redirect(errorQuery(back.split("?")[0] ?? "/admin", "That control is missing something it needs."));

  // A minute, not ten seconds: some ops ask the provider or a model and say
  // what they found, and cutting that off reports a working op as a failure.
  const result = await callWorker<{ detail?: string }>(
    "/admin/control",
    { userId: admin.userId, control },
    60_000,
  );
  // Every console page, not only the one pressed from: a disconnect changes
  // the workspace page, the accounts list and Issues alike, and a page
  // rendered before the press must not be the one shown after it.
  revalidatePath("/admin", "layout");
  const path = back.split("?")[0] ?? "/admin";
  redirect(controlLanding(path, result.ok ? { ok: true, detail: result.data?.detail } : { ok: false, error: result.error }));
}

/**
 * Adding, changing and removing admins. The worker performs it after checking
 * the caller is an owner, and keeps the platform from losing its last owner.
 */
export async function adminTeam(formData: FormData): Promise<void> {
  const admin = await requirePlatformAdmin();
  const back = "/admin/team";
  const kind = String(formData.get("op") ?? "");
  const text = (name: string) => String(formData.get(name) ?? "").trim();
  const op =
    kind === "add"
      ? { op: "add", email: text("email").toLowerCase(), role: text("role") }
      : kind === "set-role"
        ? { op: "set-role", targetUserId: text("targetUserId"), role: text("role") }
        : kind === "remove"
          ? { op: "remove", targetUserId: text("targetUserId") }
          : kind === "revoke-invite"
            ? { op: "revoke-invite", email: text("email").toLowerCase() }
            : null;
  if (!op) redirect(errorQuery(back, "That request is missing something it needs."));
  const result = await callWorker<{ detail?: string }>("/admin/admins", { userId: admin.userId, op }, 15_000);
  revalidatePath("/admin", "layout");
  redirect(controlLanding(back, result.ok ? { ok: true, detail: result.data?.detail } : { ok: false, error: result.error }));
}
