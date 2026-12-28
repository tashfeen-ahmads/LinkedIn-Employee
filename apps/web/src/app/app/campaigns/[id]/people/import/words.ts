import type { ImportSummary } from "@le/shared";

export function peopleWord(n: number): string {
  return `${n} ${n === 1 ? "person" : "people"}`;
}

/**
 * How long the list takes, before anybody asks why nothing has happened.
 *
 * The rate is what the account's daily viewing allowance has left after the
 * day's invitations, so it is said as an estimate and as days: a list of three
 * hundred is weeks, and finding that out afterwards reads as a broken upload.
 */
export function waitSentence(summary: Pick<ImportSummary, "waiting" | "perDay" | "days" | "campaignStatus">): string {
  const days = `${summary.days} working ${summary.days === 1 ? "day" : "days"}`;
  const paused = summary.campaignStatus === "paused" ? " Nothing is opened while this campaign is paused." : "";
  return `Nora first opens each person's LinkedIn profile to check who they are, and they may see that you viewed it. To protect your account this is about ${summary.perDay} a day at most, inside your sending hours, so expect about ${days} for everybody waiting. Somebody LinkedIn cannot show, or who turns out to be on another list, is left out then and the reason is on People.${paused}`;
}

/** What adding people leads to, by the state of the campaign they join. */
export function whatHappensNext(status: string): string {
  if (status === "running") {
    return "Each person is invited automatically once their profile has been checked and their note written. There is no further review step, so remove anybody you are unsure of on People, or pause the campaign first.";
  }
  if (status === "paused") {
    return "They wait on the list while the campaign is paused. When you resume it, each one is checked and then invited automatically, with no further review step.";
  }
  return "They wait on the list with a note written for you to read. Nobody is invited until you launch. Anybody still being checked when you launch is invited automatically once that is done.";
}
