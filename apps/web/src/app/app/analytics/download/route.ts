import { resultPeriod } from "@le/shared";
import { requireSession } from "@/lib/workspace";
import { createClient } from "@/lib/supabase-server";
import { readFunnelData } from "@/lib/funnel-data";
import { canSeeTeamFunnel, scopeFunnel } from "@/lib/funnel-scope";
import { workspaceUsesOwnBookingLink } from "@/lib/booking-link";
import { resultsCsv } from "@/lib/results";
import { errorQuery } from "@/lib/worker";
import { seeOther } from "@/lib/see-other";

/**
 * The figures on Results, as a CSV.
 *
 * The same reads and the same scoping as the page: the workspace comes from
 * the session and never from the address, and a rep gets their own campaigns.
 * The only thing the request may choose is the period.
 */
export async function GET(request: Request) {
  const session = await requireSession();
  const days = resultPeriod(new URL(request.url).searchParams.get("days"));
  const now = Date.now();

  let csv: string;
  try {
    const supabase = await createClient();
    const [everything, { data: profiles, error }, ownBookingLink] = await Promise.all([
      readFunnelData(supabase, session.workspaceId),
      supabase.from("customer_profiles").select("id, name").eq("workspace_id", session.workspaceId),
      workspaceUsesOwnBookingLink(supabase, session.workspaceId),
    ]);
    if (error) throw new Error(error.message);
    const wholeTeam = canSeeTeamFunnel(session.role);
    csv = resultsCsv({
      funnel: scopeFunnel(everything, { userId: session.userId, canSeeTeam: wholeTeam }),
      profiles: profiles ?? [],
      days,
      now,
      ownBookingLink,
      wholeTeam,
    });
  } catch (error) {
    // Back to the page with a sentence, never a half-written file.
    console.error(`[results] download: ${error instanceof Error ? error.message : String(error)}`);
    return seeOther(errorQuery("/app/analytics", "The download did not finish. Try again in a minute."));
  }

  return new Response(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="results-last-${days}-days-${new Date(now).toISOString().slice(0, 10)}.csv"`,
      "cache-control": "no-store, private",
    },
  });
}
