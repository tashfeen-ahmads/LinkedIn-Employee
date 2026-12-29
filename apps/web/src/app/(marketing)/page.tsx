import type { Metadata } from "next";
import { Faq, FAQ_ITEMS } from "@/components/marketing";
import { Decisions, HOME_TITLE, Hero, Intro, LatestGuides, Notes, Presence, Replies, SafetyBento, SalesNavigator } from "@/components/home";
import { FaqSchema, SoftwareSchema, VideoSchema } from "@/components/schema";
import { SITE, pageMeta } from "@/lib/site";

export const metadata: Metadata = pageMeta({
  title: HOME_TITLE,
  description: SITE.description,
  path: "/",
});

/*
 * Eleven sections, in the order a buyer asks: what it is, what it looks like
 * at work (the film), what is left for them to do, whether it works with the
 * search they already pay for, whether it will sound like them, whether it
 * will cost them the account, what happens when somebody answers, what it
 * keeps doing between conversations, the questions people ask first, the
 * newest guides, and the one ask (the closing band, from the layout).
 */
export default function HomePage() {
  return (
    <>
      <SoftwareSchema />
      <FaqSchema items={FAQ_ITEMS} />
      <VideoSchema />
      <Hero />
      <Intro />
      <Decisions />
      <SalesNavigator />
      <Notes />
      <SafetyBento />
      <Replies />
      <Presence />
      <Faq eyebrow="FAQ" id="faq" wide />
      <LatestGuides />
    </>
  );
}
