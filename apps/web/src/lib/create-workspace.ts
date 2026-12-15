import { createClient } from "@/lib/supabase-server";
import { callWorker } from "@/lib/worker";
import { requestAccountEmails } from "@/lib/account-emails";
import { isValidTimezone } from "@le/shared";
import { sourceFromForm } from "@/lib/onboarding-stash";

/**
 * First run. Creates the workspace and kicks off the Strategy Agent, so the
 * first screen a new user sees is their own Business Profile rather than an
 * empty dashboard.
 */
export async function createWorkspace(formData: FormData): Promise<string> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return "/login";

  // A second press, or a retry after the first one worked, must not make a
  // second workspace.
  const { data: existing } = await supabase.from("memberships").select("workspace_id").eq("user_id", user.id).limit(1);
  if (existing?.length) return "/onboarding";

  const companyName = String(formData.get("companyName") ?? "").trim();
  const websiteUrl = String(formData.get("websiteUrl") ?? "").trim();
  const linkedinCompanyUrl = String(formData.get("linkedinCompanyUrl") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const fullName = String(formData.get("fullName") ?? "").trim();

  if (!companyName) return "/onboarding?error=company-name";
  // A LinkedIn page alone is not enough yet: it is read only once LinkedIn is
  // connected (rule 78), and a Sage run given only the address came back blank. It still travels beside a website or a description.
  if (!websiteUrl && !description) return "/onboarding?error=source-missing";

  const slug = `${slugify(companyName)}-${Math.random().toString(36).slice(2, 7)}`;

  // One call, not three. A workspace is only visible to its members, so
  // inserting it here and asking for the new id back was refused by the SELECT
  // policy — the membership that would make it visible is written next. The
  // function does both writes together, under the caller's own identity.
  const { data: workspaceId, error } = await supabase.rpc("create_workspace", {
    p_name: companyName,
    p_slug: slug,
    p_full_name: fullName || null,
  });
  if (error || !workspaceId) return `/onboarding?error=${encodeURIComponent(error?.message ?? "Could not create workspace")}`;

  /*
   * Everything else this product needs about a person, written now.
   *
   * Onboarding used to collect five things and the profile screen then asked
   * for six more — a bio, a timezone, sending hours, a Sales Navigator tick
   * and an autonomy setting — on a page somebody had to go and find. Each of
   * those six steers an agent, so until they were answered the product ran on
   * defaults nobody chose: the writer had no voice to use, the limiter read
   * 8-to-18 in UTC, and the Targeting Agent searched a tier the account may
   * not have.
   *
   * That last one is not cosmetic. A search sent to a tier an account does
   * not hold returns nobody at all (rule 12), which reads on screen as "your
   * customer profile matched nobody" rather than "you are not subscribed". A
   * default guessed here is a campaign that silently finds nothing.
   *
   * So the answers land before the Strategy Agent is even asked to run, and
   * the profile screen becomes somewhere to change them rather than the place
   * they are first demanded.
   */
  const bio = String(formData.get("bio") ?? "").trim();
  const address = String(formData.get("address") ?? "").trim();
  const timezone = String(formData.get("timezone") ?? "").trim();

  const profilePatch: { bio?: string; address?: string; timezone?: string } = {};
  if (bio) profilePatch.bio = bio;
  if (address) profilePatch.address = address;
  // Only a zone this runtime can actually evaluate. An unreadable one falls
  // back to UTC inside the limiter and says nothing, which is how this
  // deployment came to invite New Yorkers at four in the morning.
  if (timezone && isValidTimezone(timezone)) profilePatch.timezone = timezone;
  if (Object.keys(profilePatch).length > 0) {
    await supabase.from("profiles").update(profilePatch).eq("id", user.id);
  }

  // The Strategy Agent runs in the worker; the web tier only enqueues it. A
  // worker outage must not lose the signup, so this does not block — the
  // workspace exists and the user can retry from the dashboard.
  //
  // But it is not silent either. Without this the first screen after signing up
  // is an empty dashboard that looks like the product doing nothing, when in
  // fact nothing was ever started.
  /*
   * The sending window and the search tier belong to the LinkedIn account,
   * which does not exist yet — nobody has connected one. They are stashed on
   * the workspace so the row can take them the moment it is created, rather
   * than being asked for a second time after connecting.
   */
  const start = Number(formData.get("start"));
  const end = Number(formData.get("end"));
  const days = [1, 2, 3, 4, 5, 6, 0].filter((day) => formData.get(`day-${day}`) === "on");
  const hoursUsable =
    Number.isInteger(start) && Number.isInteger(end) && start >= 0 && end <= 24 && start < end && days.length > 0;

  await supabase
    .from("workspaces")
    .update({
      onboarding: {
        workingHours: hoursUsable ? { start, end, days } : null,
        // The plan question; the older yes/no Sales Navigator answer is still
        // read so a form loaded before this shipped is not misread.
        //
        // Null when the form did not ask: the business step no longer does,
        // and the LinkedIn step records the plan right before connecting. A
        // `false` written here would read as an answer nobody gave.
        hasSalesNavigator: formData.has("linkedinPlan") || formData.has("hasSalesNavigator")
          ? formData.get("linkedinPlan") === "sales_navigator" || formData.get("hasSalesNavigator") === "on"
          : null,
        hasPremium: formData.has("linkedinPlan")
          ? formData.get("linkedinPlan") === "premium" || formData.get("linkedinPlan") === "sales_navigator"
          : null,
        autonomy: formData.has("autonomy") ? (formData.get("autonomy") === "autonomous" ? "autonomous" : "supervised") : null,
        // What the Strategy Agent is about to be asked to read, kept so a run
        // that fails can be retried from the dashboard. Without it the only
        // copy was the job itself, and the only way to start another was the
        // onboarding form — which a person with a workspace is sent past.
        source: sourceFromForm(formData),
      } as never,
    })
    .eq("id", workspaceId);

  const queued = await callWorker("/jobs/strategy", {
    workspaceId,
    userId: user.id,
    websiteUrl: websiteUrl || undefined,
    linkedinCompanyUrl: linkedinCompanyUrl || undefined,
    description: description || undefined,
  });

  // The operators hear that onboarding finished, and anybody whose welcome
  // was lost to a worker blip at signup gets it now.
  await requestAccountEmails(user.id);

  // On to the next step either way. The business step says plainly when Sage
  // could not be started and offers to start it again, so a worker blip does
  // not lose the signup.
  if (!queued.ok) console.error(`[onboarding] strategy not queued: ${queued.error}`);

  // "Scrape my website" pressed on this form (rule 74): the site is read now,
  // and the business step shows what was found for the owner to confirm.
  if (formData.get("scrape") === "1" && websiteUrl) {
    const scraping = await callWorker("/jobs/site-research", { workspaceId, userId: user.id, url: websiteUrl });
    if (!scraping.ok) console.error(`[onboarding] site research not queued: ${scraping.error}`);
    return "/onboarding?step=business#website-research";
  }
  return "/onboarding";
}

function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "workspace";
}
