import Link from "next/link";
import { requireSession } from "@/lib/workspace";
import { createClient } from "@/lib/supabase-server";
import { PageNotice } from "@/components/page-notice";
import { PageHeader, Section, Empty } from "@/components/page";
import { Availability } from "./availability";
import { EXTERNAL_BOOKINGS_UNCOUNTED, isBookedElsewhere, profileHref } from "@le/shared";
import { workspaceUsesOwnBookingLink } from "@/lib/booking-link";
import { dayKey, formatDate, formatTime, isoAttr } from "@/lib/format";

export const dynamic = "force-dynamic";

/**
 * Meetings, and the settings that make one possible.
 *
 * This was a list with four hundred lines of availability settings stacked
 * underneath it: working hours, a calendar feed, and a blackout list, all open
 * at once, so somebody arriving to check who they were seeing on Thursday
 * scrolled through three forms to find out.
 *
 * Tabs, not sections. Both halves belong to this screen — the settings are
 * what turn an offered time into a booking — but only one of them is ever the
 * reason you opened it. They are query-string tabs rather than client state so
 * a tab is a link somebody can bookmark or send to a colleague, and the page
 * still works with no JavaScript at all.
 */
type Tab = "upcoming" | "past" | "availability";

const TABS: { id: Tab; label: string }[] = [
  { id: "upcoming", label: "Upcoming" },
  { id: "past", label: "Past" },
  { id: "availability", label: "Availability" },
];

export default async function MeetingsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; notice?: string; tab?: string }>;
}) {
  const params = await searchParams;
  const tab: Tab = TABS.some((t) => t.id === params.tab) ? (params.tab as Tab) : "upcoming";

  const session = await requireSession();
  const supabase = await createClient();
  const now = new Date();

  /*
   * Two reads, each from its own end of time.
   *
   * One read of the oldest two hundred, split afterwards, stopped showing the
   * future once a workspace had two hundred meetings behind it: every row it
   * read was in the past, and the Upcoming tab said "Nothing booked yet" on the
   * morning of a call. The next ones and the last ones are different questions,
   * so they are asked separately.
   */
  const MEETINGS = "id, prospect_id, starts_at, ends_at, meeting_url, brief, status, booked_via";
  const linksSince = new Date(now.getTime() - 30 * 86_400_000).toISOString();
  const [
    { data: ahead },
    { data: behind },
    { data: me },
    ownBookingLink,
    { data: bookedEvents },
    linksSent,
    linksUsed,
  ] = await Promise.all([
    supabase
      .from("meetings")
      .select(MEETINGS)
      .eq("workspace_id", session.workspaceId)
      .gte("starts_at", now.toISOString())
      .order("starts_at", { ascending: true })
      .limit(200),
    supabase
      .from("meetings")
      .select(MEETINGS)
      .eq("workspace_id", session.workspaceId)
      .lt("starts_at", now.toISOString())
      .order("starts_at", { ascending: false })
      .limit(200),
    supabase.from("profiles").select("booking_url, timezone").eq("id", session.userId).maybeSingle(),
    // Anybody here sending their own scheduling link, not only the viewer: a
    // teammate's Calendly bookings are missing from this list just the same.
    workspaceUsesOwnBookingLink(supabase, session.workspaceId),
    /*
     * Meetings booked where no time reached us (rule 72): the prospect said
     * they booked on the rep's own link, or the rep pressed "I have booked
     * it" on a hold that kept no time. The funnel counted them and this page,
     * which reads only `meetings`, showed none, so a workspace with two booked
     * meetings saw "Nothing booked yet" (audit 14 Dec 2026, P1-2). Read from
     * the event, never written as a `meetings` row with an invented time
     * (rule 18).
     */
    supabase
      .from("events")
      .select("id, subject_type, subject_id, payload, created_at")
      .eq("workspace_id", session.workspaceId)
      .eq("name", "meeting.booked")
      .order("created_at", { ascending: false })
      .limit(100),
    // Whether the booking page Nora sends is being used: counts only, never a token.
    supabase
      .from("booking_links")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", session.workspaceId)
      .gte("created_at", linksSince),
    supabase
      .from("booking_links")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", session.workspaceId)
      .gte("created_at", linksSince)
      .not("meeting_id", "is", null),
  ]);

  const elsewhereEvents = (bookedEvents ?? []).filter(
    (e) => e.subject_type === "conversation" && e.subject_id && isBookedElsewhere(e.payload),
  );
  const { data: elsewhereConversations } = elsewhereEvents.length
    ? await supabase
        .from("conversations")
        .select("id, prospect_id")
        .eq("workspace_id", session.workspaceId)
        .in("id", elsewhereEvents.map((e) => e.subject_id as string))
    : { data: [] };
  const prospectOfConversation = new Map((elsewhereConversations ?? []).map((c) => [c.id, c.prospect_id]));
  // One line per person: the newest word on it wins.
  const elsewhere = [
    ...new Map(
      elsewhereEvents
        .map((e) => ({ event: e, prospectId: prospectOfConversation.get(e.subject_id as string) }))
        .filter((e): e is { event: (typeof elsewhereEvents)[number]; prospectId: string } => Boolean(e.prospectId))
        .map((e) => [e.prospectId, e] as const)
        .reverse(),
    ).values(),
  ].reverse();

  // Every time on this screen is on the rep's clock. Rendered on the server
  // these were UTC, so a 7pm New York call sat under tomorrow's heading.
  const timezone = me?.timezone || "UTC";
  // Cancelled meetings are never "upcoming", whatever their time says.
  const upcoming = (ahead ?? []).filter((m) => m.status !== "cancelled");
  const past = [
    ...(ahead ?? []).filter((m) => m.status === "cancelled").reverse(),
    ...(behind ?? []),
  ];
  const shown = tab === "past" ? past : upcoming;

  const wanted = [...new Set([...shown.map((m) => m.prospect_id), ...elsewhere.map((e) => e.prospectId)])];
  const { data: prospects } = wanted.length
    ? await supabase
        .from("prospects")
        .select("id, first_name, last_name, title, company, linkedin_url, fit_reasons")
        .in("id", wanted)
    : { data: [] };
  const prospectById = new Map((prospects ?? []).map((p) => [p.id, p]));

  return (
    <>
      <PageHeader
        title="Meetings"
        lede="Who you are seeing, and the hours the agent is allowed to offer."
        actions={
          <>
            {/* Where a calendar is connected (rule 73): the hours here are
                only as good as what Nora can see of the rep's diary. */}
            <Link className="btn ghost small" href="/app/profile/integrations">
              Connect a calendar
            </Link>
            {me?.booking_url ? (
              <a className="btn ghost small" href={me.booking_url} target="_blank" rel="noreferrer noopener">
                Your booking page
              </a>
            ) : null}
          </>
        }
      />

      <PageNotice error={params.error} notice={params.notice} />

      {/*
        Said on every tab, not only when the list is empty (rule 31). A list
        with three meetings on it reads as the whole diary, and the ones booked
        on somebody's own scheduling page are exactly the ones it cannot show.
      */}
      {ownBookingLink ? (
        <div className="notice">
          <p className="small">{EXTERNAL_BOOKINGS_UNCOUNTED}</p>
        </div>
      ) : null}

      <nav className="tabs" aria-label="Meetings">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={t.id === "upcoming" ? "/app/meetings" : `/app/meetings?tab=${t.id}`}
            className="pill"
            aria-current={tab === t.id ? "page" : undefined}
          >
            {t.label}
            {t.id === "upcoming" && upcoming.length ? ` (${upcoming.length})` : ""}
            {t.id === "past" && past.length ? ` (${past.length})` : ""}
          </Link>
        ))}
      </nav>

      {tab !== "availability" && (linksSent.count ?? 0) > 0 ? (
        <p className="small muted">
          Booking page: sent to {linksSent.count} {linksSent.count === 1 ? "person" : "people"} in the last 30 days,{" "}
          {linksUsed.count ?? 0} booked from it.
        </p>
      ) : null}

      {tab === "upcoming" && elsewhere.length ? (
        <Section
          title="Booked elsewhere"
          description="They booked on your own scheduling page, or you marked it booked. Nora does not know the time, so check that calendar."
        >
          <div className="stack-2">
            {elsewhere.map(({ event, prospectId }) => {
              const prospect = prospectById.get(prospectId);
              const name = prospect
                ? `${prospect.first_name ?? ""} ${prospect.last_name ?? ""}`.trim() || "Prospect"
                : "Prospect";
              return (
                <article key={event.id} className="meeting-row card tight">
                  <div className="meeting-when">
                    <span className="meeting-time">Time not known</span>
                    <span className="tiny subtle">noted {formatDate(event.created_at, timezone)}</span>
                  </div>
                  <div className="meeting-who">
                    <strong>{name}</strong>
                    <p className="small muted">
                      {[prospect?.title, prospect?.company].filter(Boolean).join(" · ") || "No title or company given"}
                    </p>
                  </div>
                  <div className="meeting-actions">
                    <span className="pill tiny" title="Booked outside Nora's calendar">
                      {(event.payload as { external?: boolean } | null)?.external ? "they said they booked" : "marked booked"}
                    </span>
                    {prospect?.linkedin_url ? (
                      <a
                        className="btn ghost small"
                        href={profileHref(prospect.linkedin_url) ?? undefined}
                        target="_blank"
                        rel="noreferrer noopener"
                        aria-label={`${name}'s LinkedIn profile`}
                      >
                        Profile
                      </a>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        </Section>
      ) : null}

      {tab === "availability" ? (
        <Availability />
      ) : shown.length === 0 && (tab !== "upcoming" || elsewhere.length === 0) ? (
        <Empty
          title={tab === "past" ? "Nothing has happened yet" : "Nothing booked yet"}
          action="Set your hours"
          href="/app/meetings?tab=availability"
        >
          {me?.booking_url
            ? "Reese can send your own booking page when a prospect wants to meet, and also offers times from the hours you set. Meetings booked from those times appear here."
            : "Reese offers times from the hours you set and books the one a prospect accepts. It never invents a time: the only slots that reach anybody are the ones this product worked out you were free for."}
        </Empty>
      ) : (
        <>
          {groupByDay(shown, now, timezone).map((group) => (
            <Section key={group.label} title={group.label}>
              <div className="stack-2">
                {group.meetings.map((meeting) => {
                  const prospect = prospectById.get(meeting.prospect_id);
                  const name = prospect
                    ? `${prospect.first_name ?? ""} ${prospect.last_name ?? ""}`.trim() || "Prospect"
                    : "Prospect";
                  const reasons = Array.isArray(prospect?.fit_reasons)
                    ? (prospect.fit_reasons as string[])
                    : [];
                  const starts = new Date(meeting.starts_at);

                  return (
                    <article key={meeting.id} className="meeting-row card tight">
                      {/* The time first and in its own column: this list is
                          scanned down the left edge, not read across. */}
                      <div className="meeting-when">
                        <time className="meeting-time" dateTime={isoAttr(meeting.starts_at)}>
                          {formatTime(meeting.starts_at, timezone)}
                        </time>
                        <span className="tiny subtle">
                          {Math.max(
                            1,
                            Math.round(
                              (new Date(meeting.ends_at).getTime() - starts.getTime()) / 60_000,
                            ),
                          )}{" "}
                          min
                        </span>
                      </div>

                      <div className="meeting-who">
                        <strong>{name}</strong>
                        <p className="small muted">
                          {[prospect?.title, prospect?.company].filter(Boolean).join(" · ") || "No title or company given"}
                        </p>
                        {/* Why they matched, right here. It is the one thing
                            worth reading in the thirty seconds before a call,
                            and it used to be a click away on another page. */}
                        {reasons.length ? (
                          <p className="tiny subtle prose">{reasons.slice(0, 2).join("; ")}</p>
                        ) : null}
                      </div>

                      <div className="meeting-actions">
                        {meeting.status === "cancelled" ? (
                          <span className="pill tiny warning">cancelled</span>
                        ) : null}
                        {meeting.booked_via === "link" ? (
                          <span className="pill tiny" title="Booked from a link you sent">
                            self-booked
                          </span>
                        ) : null}
                        {meeting.meeting_url ? (
                          <a
                            className="btn secondary small"
                            href={meeting.meeting_url}
                            target="_blank"
                            rel="noreferrer noopener"
                            aria-label={`Join the call with ${name}`}
                          >
                            Join
                          </a>
                        ) : null}
                        {prospect?.linkedin_url ? (
                          <a
                            className="btn ghost small"
                            href={profileHref(prospect.linkedin_url) ?? undefined}
                            target="_blank"
                            rel="noreferrer noopener"
                            aria-label={`${name}'s LinkedIn profile`}
                          >
                            Profile
                          </a>
                        ) : null}
                      </div>
                    </article>
                  );
                })}
              </div>
            </Section>
          ))}
        </>
      )}
    </>
  );
}

/**
 * Today, Tomorrow, then the date.
 *
 * A flat list of timestamps makes somebody read every row to find out whether
 * anything is today — which is the only question most visits to this page are
 * asking.
 */
function groupByDay<T extends { starts_at: string }>(
  meetings: T[],
  now: Date,
  timezone: string,
): { label: string; meetings: T[] }[] {
  // Days are the rep's days, not UTC's — "Today" means today where they are.
  const today = dayKey(now, timezone);
  const tomorrow = dayKey(new Date(now.getTime() + 86_400_000), timezone);

  const groups = new Map<string, T[]>();
  for (const meeting of meetings) {
    const key = dayKey(meeting.starts_at, timezone);
    groups.set(key, [...(groups.get(key) ?? []), meeting]);
  }

  return [...groups.entries()].map(([key, items]) => ({
    label:
      key === today
        ? "Today"
        : key === tomorrow
          ? "Tomorrow"
          : // The key is already the rep's calendar day, so it is read back at
            // noon UTC and printed in UTC: that names the same date whatever
            // the server's own zone is.
            new Date(`${key}T12:00:00Z`).toLocaleDateString("en-US", {
              weekday: "long",
              day: "numeric",
              month: "long",
              timeZone: "UTC",
            }),
    meetings: items,
  }));
}
