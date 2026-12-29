/**
 * The introductory film on the home page, in one place: the player, the
 * written transcript and the VideoObject markup all read from here. The
 * source project is ~/nora-video (branch homepage-intro); its screens are
 * redrawn from the real app with sample data, labelled on screen.
 */
export const INTRO_VIDEO = {
  src: "/video/nora-intro.mp4",
  poster: "/video/nora-intro-poster.webp",
  name: "Meet Nora, the AI SDR for LinkedIn",
  description:
    "A short tour of Nora: a campaign, the people it finds with a reason for each match, the note it writes, the follow-ups, and how replies are approved.",
  uploadDate: "2026-12-29T00:00:00Z",
  seconds: 87,
  lengthLabel: "1:27",
} as const;

/** What the narrator says, word for word, one paragraph per scene. */
export const INTRO_TRANSCRIPT = [
  "Meet Nora, your AI SDR for LinkedIn. Nora finds the people you want to reach, starts a personal conversation with each one, and helps you book more meetings. So, this is a campaign. You can see who was invited, who said yes, who replied, and which meetings got booked.",
  "It's super easy to use. You describe the customer you want, and Nora finds those people on LinkedIn. Every person gets a match score, with the reasons right next to it. So you always know why somebody is on your list.",
  "Then Nora writes a note for each person, and shows you exactly what it was written from. While someone is waiting in the queue, you can read their note, change it, or take them off the list.",
  "Here's your sequence. Nora sends the connection request, and when somebody accepts, the follow-ups go out on their own. If they stay quiet, the invite is withdrawn after two weeks. And the daily limits are built in, so your account is never blasting people.",
  "Now, when someone replies, Nora drafts the answer, and it waits for you. Approve it, edit it, or discard it. And when you're ready, you can turn on Autopilot. Then Nora answers questions, follows up, and books the call. By default, pricing, legal, or anything negative still waits for a person.",
  "So that's an AI SDR that does the work, and shows you every step. If you'd like to see it running for your business, start your free trial today. You get 14 days, and you don't need a card.",
] as const;
