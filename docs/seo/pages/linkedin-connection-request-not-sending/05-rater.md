# 05 Cold rater + fact check: /guides/linkedin-connection-request-not-sending

Fresh agents, given only the rendered page text, the rater rubric (RULEBOOK section 2, row 5), the five LinkedIn Help pages and the code paths for Nora's numbers.

## Round 1 (2026-12-21)

| Dimension | Score | Why |
|---|---|---|
| Answers fast | 90 | Lede 64 words names all nine causes; capsule 62 words, 2 over |
| Information gain | 94 | Decision table, 3-question flow, note allowance as a false limit, withdraw lockout, one-request test, LinkedIn's 3 vs 5 note disagreement |
| Accuracy | 84 | All five LinkedIn pages and Nora numbers check out except the faults below |
| Flow | 86 | Three-week lockout said 5 times; restriction timings twice; "support cannot remove it" twice |
| Voice | 88 | "Third-party reports/guides" research-log lines; "genuinely", "simply"; "slow down signal" |
| Title and meta | 95 | Title 59, meta 148, keyword once |
| Zero overlap | 93 | 8-gram overlap 0.4 to 0.5% per related guide |

Accuracy faults: (1) pending warning is 150 or more and only while cleanup is off (needs-you.ts); (2) "Third-party reports cluster around 100 a week" unsourced; (3) table caption credited LinkedIn for every cell; (4) "LinkedIn can hold invites for up to a month" misread 4800; (5) FAQ "third-party guides report this one" unsourced.

### Fixes applied (all)
- Pending warning: "while cleanup of older ones is off, warns the owner once an account carries 150 or more pending" (from `pendingInvitesWarn`).
- Weekly number tied to Nora's own code: "plan around {invitesPerWeek} a week counted over the last seven days, the ceiling Nora holds every account to".
- Caption: "Causes and wait times from LinkedIn's help center, December 2026."
- Table cell: "Too many pending can block new invites for up to a month."
- FAQ 1: "It usually follows a fast run of invitations. It is a slow-down signal..."
- Capsule cut to 57 words; "genuinely", "simply" removed.
- Repetition: FAQ 2 no longer restates the three weeks; FAQ 5 shortened; "Do not wait on support" bullet dropped (kept in FAQ 6).
- Flow step 1: email prompt split out as its own visible cause.
- Not applied: "Compared" header cell is the shared CompareTable's sr-only label (site-wide component, out of scope).

## Round 2 (2026-12-21, new fresh agent)

| Dimension | Score | Why |
|---|---|---|
| Answers fast | 93 | Lede 64 words; capsule 57 words with a usable triage rule |
| Information gain | 92 | Note allowance as a false limit, 3 vs 5 disagreement, one-request test, three-week lockout |
| Accuracy | 86 | Four faults below; all LinkedIn numbers and Nora numbers otherwise match |
| Flow | 85 | Diagnosis given three times (capsule, flow, test H2); lockout 4 times; email FAQ copies the body |
| Voice | 91 | "the next section and the restriction section are yours" |
| Title and meta | 95 | Unchanged |
| Zero overlap | 98 | 8-gram overlap 0.3 to 0.4% |

Accuracy faults: (1) "cleanup of older ones" misdescribed `withdraw_old_invites` (it withdraws invitations sent outside Nora at 21 days); (2) 4800 names a third trigger (suspected automation) the page left out; (3) "ten requests ... an hour" unsupported; (4) caption still credited LinkedIn for the signs and fixes.

### Fixes applied (all)
- Callout: "until the owner turns on cleanup of invitations sent outside Nora (withdrawn at {withdrawOutsideAfterDays} days), warns the owner once an account carries {pendingInvitesWarn} or more pending."
- Limits section now names all three 4800 triggers, including suspected automation tools.
- "a burst of requests back to back can read as a script" (no invented number).
- Caption: "...December 2026; the signs and fixes are ours."
- One-request test list cut to a pointer at the three questions plus the "Before you retry" box.
- Email FAQ rewritten so it no longer copies the body; lockout no longer repeated in "What not to do".
- a548094 wording mirrored: "The member has over 500 connections or has set Follow as their default."

## Round 3, fix-and-confirm (2026-12-21, new fresh agent)

| Dimension | Score | Why |
|---|---|---|
| Answers fast | 91 | Lede 64 words names all nine causes; capsule 57 words |
| Information gain | 93 | Note refusal read as a rate limit, 3 vs 5 pages, lockout, backlog, email prompt as a User Agreement flag, decision tree |
| Accuracy | 94 | 18 claims checked against 4800, a550555, a563153, 62928, a548094 and code; no faults |
| Flow | 90 | Light repetition between capsule, tree and test section |
| Voice | 92 | Grade about 7; no bans, no research-log lines |
| Title and meta | 95 | Title 59, meta 148 |
| Zero overlap | 97 | 5-gram 1.6 to 2.8%, 8-gram 0.5% or less |

Accuracy faults: none. **Verdict: PASS** (every dimension 90+).

Optional polish applied: flow step 3 hedged ("most likely you withdrew this person"); the no-note retry sentence narrowed to refusals "in words that can mean the notes are spent" (matches `mightBeNoteQuota`). Not applied: capsule reorder (it already passes, and its first sentence is the test the page is built on).
