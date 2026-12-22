# 01 Research: /guides/message-someone-on-linkedin-without-connecting

Date: 2026-12-22. SERP file: `SERP.md` in this folder (it also states what the SERP read could not see). Brief: row 2 of "New page candidates, ranked" in `docs/seo/keywords/2026-12-15-clusters.md`.

**VERDICT: BUILD.** Distinct intent, no registry query clash, and a correction the ranking pages lack.

- **Primary keyword:** how to message someone on linkedin without connecting
- **Intent (one line):** the reader wants to reach a specific person who is not a connection and needs to know which route works for their account, what it costs and how to do it.
- **Page type:** how-to guide built from a list of routes (6 of 6 full guides).
- **Word target:** 1,900 to 2,150. That range sits inside +/-15% of both medians: six guides from the exact query (~2,230, so 1,900 to 2,565) and all nine guides (~1,870, so 1,590 to 2,150). Floor 800.

## Title and meta (H1 = title)
- **Title (53):** How to message someone on LinkedIn without connecting
- Alternate (54), list pattern: Message someone on LinkedIn without connecting: 5 ways
- **Meta (152):** Learn how to message someone on LinkedIn without connecting: note, Open Profile, group, coworker and InMail routes, what each costs, and who can use it.

The title is the exact query in the "How to message someone on LinkedIn ..." form used by HubSpot, SocialBee, Lilach Bullock and Tomba. The meta copies the "Learn how to ... + list of routes" pattern.

## H2 skeleton
| # | H2 | Basis |
|---|---|---|
| 1 | Who you can message on LinkedIn without connecting | 5 of 6. Holds the route table (value-add) |
| 2 | Send a connection request with a note | 5 of 6 |
| 3 | Message an Open Profile for free | 4 of 6 |
| 4 | Message someone in a shared LinkedIn group | 6 of 6. H3: Current coworkers. H3: Why the event route stopped working |
| 5 | Send an InMail | 4 of 6. Short: numbers belong to the limits page |
| 6 | Ask a mutual connection, or use email | 3 of 6 for each |
| 7 | What to write when you are not connected | 5 of 6. Include 2 or 3 short messages, each for a different route |
| 8 | Why you can't message someone on LinkedIn | 3 of 6 (FAQ in two, H2 in one), plus strong autocomplete |
| 9 | FAQ | all |
| 10 | Conclusion | rulebook gate |

The "5 ways" in the alternate title = note, Open Profile, group, coworker, InMail. Mutual connection and email are fallbacks, not LinkedIn messages to that person.

## FAQ (6, none repeats an H2)
1. Can you message someone on LinkedIn without Premium? (note, Open Profile, group or coworker request; not InMail)
2. Is it better to send an InMail or a connection request? (judgement: invite first, since it is free; InMail for a few people)
3. Can I message someone on LinkedIn if I only follow them? (following is not on LinkedIn's list of who you can message)
4. Will the person know if they decline my message request, and will I? (LinkedIn does not notify the sender)
5. Can I attach a file to a message request? (no)
6. Can someone reply to my connection note without accepting? (yes)

Reword 4 for the page as "Will I know if someone declines my message request?".

## Confirmed facts (LinkedIn Help, all read 2026-12-22)
Prefix for every id: `https://www.linkedin.com/help/linkedin/answer/`

| Fact | Page | LinkedIn's "last updated" |
|---|---|---|
| Free to message: 1st-degree connections and LinkedIn Pages | a554575 | 1 year ago |
| Unconnected people you may be able to message: Premium members with Open Profile on; members of a group you share and current coworkers (both by message request); others by InMail | a554575 | 1 year ago |
| LinkedIn limits how many messages a member can send in a period, with no number given; you cannot message someone who blocked you | a554575 | 1 year ago |
| Open Profile: a Premium setting that lets anyone on LinkedIn message that member free, with no InMail credit | a541684 | 1 month ago |
| Basic and free accounts can send only a limited number of Open Profile messages a month (no number given) | a541684 | 1 month ago |
| Premium can be shown on a profile without accepting Open Profile messages, so a Premium badge does not prove Open Profile is on | a541684 | 1 month ago |
| Sending to an Open Profile, desktop: their profile, Message, type, Send. Mobile: the button is named InMail | a544787 | 2 years ago |
| Group request, desktop: Groups homepage, pick the group, See all, Message next to the name, Send | a552485 | 2 years ago |
| Coworker request: Messaging, Compose, type the coworker's name, write, Send | a552485 | 2 years ago |
| The recipient can accept or privately decline; the sender is not told; no attachments; LinkedIn may limit messages to people you are not connected to | a552485 | 2 years ago |
| A group member can be messaged only if their settings allow messages from group members | a548266 | 5 years ago |
| A member can be in up to 100 groups. Group ADMINS can send 50 new message requests a day to unconnected members of their group | a544801 | 2 years ago |
| Events: the organizer can message attendees they are not connected to, one at a time. Attendees can message only attendees they are already connected to, and can no longer send a request through the event | a570508 | 11 months ago |
| InMail needs a paid plan; a Basic account must upgrade | a546814 | 8 months ago |
| InMail steps, desktop: profile, More, Message [name], optional subject, Send | a546814 | 8 months ago |
| You cannot InMail someone who turned InMail off in their message preferences | a546814, a1455996 | 8 months, 2 years ago |
| InMail credits a month: Premium Career 5, Premium Business 15, Premium All-in-One 30, Sales Navigator Core 50, Recruiter Lite 30 | a541643 | 2 months ago |
| An InMail accepted, declined or answered within 90 days gives its credit back | a541643 | 2 months ago |
| Notes: up to 200 characters; Premium has no monthly note cap | a563153 | 8 months ago |
| Free notes a month: LinkedIn's pages disagree, 3 (a563153) or 5 (a550555). Use `FREE_NOTES_PER_MONTH` and link to the note limit guide | a563153, a550555 | 8 months, 1 year ago |
| The recipient can reply to a note without accepting the invitation | a563153 | 8 months ago |
| Invitations are limited on every plan; that restriction typically lasts one week | a550555 | 1 year ago |

Note length comes from `INVITE_NOTE_MAX_CHARS` (200) and the free note count from `FREE_NOTES_PER_MONTH` (3), both in `packages/shared/src/constants.ts`. Never retype them.

## DO NOT USE (not confirmed, or LinkedIn contradicts it)
- **"Message event attendees without connecting."** Contradicted by a570508. Use it only as the correction.
- Any number for ordinary members' group requests (10 or 15 a month, 10 a week, 50 a day, 400 a week). LinkedIn's 50 a day is for group admins only.
- Any number for Open Profile messages from a free account, or for messages to connections (100 a week and similar).
- "A Message button on a stranger's profile means Open Profile is on." Vendor claim; not on the LinkedIn pages read.
- Buying extra InMail credits. LinkedIn conflicts: a546814 says not possible, a548094 says up to 10 more.
- Sending a second InMail before a reply. a541643 says you cannot; the Sales Navigator page (a101030) says it uses another credit.
- LinkedIn plan prices, and any reply rate for InMail against invitations. Not checked against a primary page.
- "Coworkers" beyond LinkedIn's own words, "current coworkers". How LinkedIn decides who counts was not found.

## Value-add the top 3 lack
1. **Route table** in H2 1. Rows: note, Open Profile, group, coworker, InMail, event. Columns: who can use it, cost, limit LinkedIn publishes ("no number published" where true), what can block it. HubSpot has a table by relationship, but not by route with limits and blockers.
2. **The event correction**, dated and linked to a570508. Three guides that surfaced for this topic still teach the old route.
3. **"Which route first" order:** coworker or shared group? Send a request. Premium badge? Try Message. Otherwise send an invite with a note. InMail last, for a few people.

## Figure idea
A drawn decision path (own SVG `<figure>`, no screenshots): "Same company now?" > "Share a group?" > "Open Profile on?" > "Notes left this month?" > "On a paid plan?", each Yes ending in its route and cost. Suggested alt: "Decision path for messaging someone on LinkedIn without connecting, from coworker request to InMail" (98 characters).

## Overlap: one line and a link, not a section
| Sub-question | Home on our site | On this page |
|---|---|---|
| InMail credits per plan, credits held, message vs InMail | `/linkedin-automation-limits` (table and FAQ) | One line: paid plans only, 5 to 50 credits a month by plan, then link |
| Note, InMail and message character limits; 3 vs 5 free notes | `/guides/linkedin-connection-note-character-limit` | One line + link. No limits table |
| Note or no note | `/guides/should-you-add-a-note-linkedin` | One line + link |
| Note wording | `/guides/linkedin-connection-request-templates` | At most one sample note + link |
| Invitation will not send, no Connect button, three-week block | `/guides/linkedin-connection-request-not-sending` | One line + link. H2 8 covers MESSAGES only |
| Weekly invitation cap | `/guides/linkedin-weekly-invitation-limit` | One clause + link |
| Event attendees as a prospecting signal | `/guides/linkedin-prospecting` (already cites a570508) | Keep the short correction here; do not cover how to work an event |
| First message after they accept | `/guides/linkedin-follow-up-after-connection` | One line + link |

## Internal links
**Out (in-sentence, each once):** `/` in the first 30%, plus the pages in the table above that the text needs (at least 3).

**In (add the day it ships, in-sentence):**
1. `/linkedin-automation-limits`: InMail paragraph after the plan table.
2. `/guides/linkedin-prospecting`: InMail section or the event attendees bullet.
3. `/guides/linkedin-connection-note-character-limit`: InMail paragraph under "Other LinkedIn message limits".
4. `/guides/linkedin-weekly-invitation-limit`: "Event and group invitations". That paragraph treats attendee messaging as possible; check it against a570508 when adding the link.
5. `/guides/linkedin-connection-request-not-sending`: where one person cannot be invited.

## Nora on this page
Existing pages say Nora does not send InMail; it sends connection requests and messages after acceptance. Do not imply it messages groups, Open Profiles or coworkers. One short mention is enough.

## Uniqueness and overlap verdict
- **Registry:** no page in `seo-content.ts` has this query or a near form of it.
- **Existing copy:** InMail, groups and events appear only as short passages on other pages. Open Profile and message requests are not explained anywhere on the site.
- **"Without Premium" variants** share this intent. Keep them here as FAQ 1; do not build a second page.
- **GSC:** not pulled in this step. The gatekeeper should confirm no existing URL already gets impressions for this query.
- **Rule 3c:** passes on the route table and the event correction.
