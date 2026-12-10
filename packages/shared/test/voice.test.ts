import { describe, expect, it } from "vitest";
import { claimsFileSent, claimsRepAction, discoveryQuestion, earlyAsk, offeredAsset, salesQuestion, tidyVoice, voiceProblems } from "../src/voice";

/*
 * Calibrated on what this deployment actually sent to real prospects in
 * October 2026. The bad ones are the reason this module exists; the good ones
 * are the shape the research says gets answered.
 */
const ALLYSON =
  "We are okd school right now manually answering questions yhe next day. I have recently brought AI ti the owners attention.  When I can convince him it will increase our traffic flow we can start looking at systems";

describe("what was sent and should not have been", () => {
  it("flags the reply that pitched a feature list and a link at somebody who said not yet", () => {
    const sent =
      "Got it — you’re answering leads the next day and you’ve already raised AI with the owner. Our Revenue Capture system handles voice, website chat and SMS, qualifies leads and books appointments to your calendar so you don’t miss after-hours opportunities. If you’d like to show the owner what that looks like, book a 15-minute walkthrough with me: https://calendar.app.google/NMnGx9SLMCGuY979A";
    const problems = voiceProblems(sent, "reply", { theirMessage: ALLYSON });
    expect(problems.join(" ")).toMatch(/characters/);
    expect(problems.join(" ")).toMatch(/dash/);
    expect(problems.join(" ")).toMatch(/opens with "got it"/);
  });

  it("flags a reply with a bracketed feature list", () => {
    const sent =
      "Sounds good — thanks for checking the calendar. Our Revenue Capture system does what your current AI does plus it actually books appointments and runs follow-up (voice/chat/SMS qualification, booking, confirmations/reminders and CRM workflows).";
    expect(voiceProblems(sent, "reply").join(" ")).toMatch(/lists several features/);
  });

  it("flags a first message that introduces the product", () => {
    const sent =
      "Thanks for connecting, Cory. I’m introducing Virtual Pros’ Revenue Capture System for RV dealers: AI inquiry handling, follow-up and appointment booking. How does your dealership handle inquiries after closing?";
    expect(voiceProblems(sent, "first_message").join(" ")).toMatch(/i'm introducing|characters|features/i);
  });

  it("flags a note that quotes a job title back in quotation marks", () => {
    const sent =
      'Amy, you’re "Practice Manager at Lucent Aesthetic" in Alamo. I connect with practice managers about easing front-desk work. Mind if we connect?';
    expect(voiceProblems(sent, "invite_note").join(" ")).toMatch(/quotation marks/);
  });

  it("flags a step that relies on a field some people do not have", () => {
    const step = "Hi {{first_name}}, how does {{company}} handle DMs overnight?";
    expect(voiceProblems(step, "first_message").join(" ")).toMatch(/\{\{company\}\}/);
    expect(voiceProblems("Hi {{first_name}}, how did you get into this line of work?", "first_message")).toEqual([]);
  });

  it("flags a sign-off and a placeholder in a reply", () => {
    expect(voiceProblems("Happy to send it over. - Tashfeen", "follow_up").join(" ")).toMatch(/sign-off/);
    expect(voiceProblems("Hi {{first_name}}, makes sense.", "reply").join(" ")).toMatch(/placeholder/);
  });
});

describe("what a person would send", () => {
  it("passes short, plain messages", () => {
    const good = [
      ["Makes sense. What do you think the owner will push back on most, the cost or the change?", "reply"],
      ["No worries, appreciate you saying so. Good luck with the season.", "reply"],
      ["Thanks for connecting, Keon. How long have you been running the shop?", "first_message"],
      ["Hi Sefina, which part of the work do you enjoy most these days?", "first_message"],
      ["Would that be useful for you?", "follow_up"],
    ] as const;
    for (const [text, kind] of good) expect(voiceProblems(text, kind), text).toEqual([]);
  });

  it("does not count a link towards the length", () => {
    const text = `Great. Grab any time that suits here: https://calendar.app.google/${"x".repeat(60)}`;
    expect(voiceProblems(text, "reply")).toEqual([]);
  });

  it("does not call a reply a mirror for sharing a common word or two", () => {
    expect(voiceProblems("Is the owner more worried about cost or about the change?", "reply", { theirMessage: ALLYSON })).toEqual([]);
  });
});

describe("feature runs and templates", () => {
  it("catches three capabilities in a row inside a sentence", () => {
    expect(
      voiceProblems("Our system handles voice, website chat and SMS so nothing slips.", "reply").join(" "),
    ).toMatch(/lists several features/);
  });

  it("does not take a greeting and a name for a list", () => {
    expect(voiceProblems("Sure, Tom and I can talk Tuesday.", "reply")).toEqual([]);
  });

  it("lets a campaign template carry {{first_name}} and a personal note carry none", () => {
    const note = "Hi {{first_name}}, I work with a few plumbing owners nearby. Would be good to connect.";
    expect(voiceProblems(note, "invite_note", { template: true })).toEqual([]);
    expect(voiceProblems(note, "invite_note").join(" ")).toMatch(/placeholder/);
    expect(voiceProblems("Hi {{first_name}}, how does {{company}} do it?", "invite_note", { template: true }).join(" ")).toMatch(
      /\{\{company\}\}/,
    );
  });
});

describe("questions a stranger will answer", () => {
  it("flags a first message that asks them to describe a process", () => {
    expect(
      voiceProblems("Thanks for connecting, Joseph. How are inquiries passed from your marketing channels to the team that follows up?", "first_message").join(" "),
    ).toMatch(/homework/);
    expect(voiceProblems("Hi {{first_name}}, how do you currently handle missed calls?", "first_message", { template: true }).join(" ")).toMatch(/homework/);
  });

  it("lets an easy question through", () => {
    expect(voiceProblems("Hi {{first_name}}, thanks for connecting. What got you into this line of work?", "first_message", { template: true })).toEqual([]);
    expect(voiceProblems("Hi {{first_name}}, thanks for connecting. How long have you been in the trade?", "first_message", { template: true })).toEqual([]);
  });

  it("flags a step that is only the offer", () => {
    expect(voiceProblems("{{pitch}}", "follow_up", { template: true }).join(" ")).toMatch(/offer on its own/);
    expect(voiceProblems("{{pitch}} Worth a look?", "follow_up", { template: true })).toEqual([]);
  });
});

describe("what the first live repair produced", () => {
  it("repairs a full stop after {{pitch}}, a lowercase start and a dash before a question, without a model", () => {
    expect(tidyVoice("{{pitch}}. interested?")).toBe("{{pitch}} Interested?");
    expect(tidyVoice("hi {{first_name}}, i help local owners. is that a priority?")).toBe(
      "Hi {{first_name}}, I help local owners. Is that a priority?",
    );
    expect(tidyVoice("Hi Jackie. as Membership Director, do you track it?")).toBe("Hi Jackie. As Membership Director, do you track it?");
    expect(tidyVoice("I create short episodes that get homeowners to call — can I send a sample?")).toBe(
      "I create short episodes that get homeowners to call. Can I send a sample?",
    );
  });

  it("names each of them as a problem, so the stored rows get repaired", () => {
    expect(voiceProblems("{{pitch}}. Want a quick call?", "follow_up", { template: true }).join(" ")).toMatch(/punctuation/);
    expect(voiceProblems("hi {{first_name}}, i help owners.", "invite_note", { template: true }).join(" ")).toMatch(/lowercase/);
    expect(voiceProblems(tidyVoice("{{pitch}}. interested?"), "follow_up", { template: true })).toEqual([]);
  });
});

describe("tidyVoice", () => {
  it("turns dashes into commas and drops a sign-off, and never shortens a sentence", () => {
    expect(tidyVoice("Email a one-page gap note—no call. Want that?")).toBe("Email a one-page gap note, no call. Want that?");
    expect(tidyVoice("Happy to send it over. — Tashfeen Ahmad")).toBe("Happy to send it over.");
    expect(tidyVoice("Keep the one-page note")).toBe("Keep the one-page note");
  });
});

describe("repeatedQuestion", () => {
  it("catches a question we already asked, in any language", async () => {
    const { repeatedQuestion, voiceProblems } = await import("../src/voice.js");
    const earlier = ["Studio City is a great spot. Which city in SE Asia are you based in now?"];
    expect(repeatedQuestion("Haha, getting there. Which city in SE Asia are you based in now?", earlier)).toBeTruthy();
    expect(voiceProblems("Glad you liked it. Which city in SE Asia are you based in now?", "reply", { ourEarlierMessages: earlier }).join(" ")).toMatch(/already asked/);
    expect(repeatedQuestion("Что отвлекло вас больше всего на главной странице?", ["Что отвлекло вас больше всего на главной странице?"])).toBeTruthy();
  });

  it("lets a new question through", async () => {
    const { repeatedQuestion } = await import("../src/voice.js");
    expect(repeatedQuestion("What does your team do with leads that come in at night?", ["Who decides about outside tools?"])).toBeNull();
  });
});

describe("a reply saying a file went when nothing can go (Freelancer, 22 Nov 2026)", () => {
  it("catches what reached the recruiter", () => {
    expect(claimsFileSent("I’ve attached my resume here. I’m open to either contract or direct-hire roles.")).toBe("attached");
    expect(claimsFileSent("Sending it again here, Erica.")).toBe("Sending it");
    expect(claimsFileSent("Here’s my resume.")).toBe("Here's my resume");
    expect(claimsFileSent("Let me send it over.")).toBe("Let me send it over");
    expect(voiceProblems("Sending it again here, Erica.", "reply").join(" ")).toContain("nothing can be attached or sent");
  });

  it("leaves ordinary sentences and a real link alone", () => {
    expect(claimsFileSent("Here’s my portfolio: https://example.com/portfolio")).toBeNull();
    expect(claimsFileSent("Here is the thing, we help agencies.")).toBeNull();
    expect(claimsFileSent("I sent the details over yesterday.")).toBeNull();
    expect(claimsFileSent("Thanks for connecting, Sam. How is the new role going?")).toBeNull();
  });

  it("an offer of a resume nobody holds is an offer of nothing", () => {
    expect(offeredAsset("Thanks for offering to take a look. I can send my resume here.", [])).toBe("resume");
    expect(offeredAsset("Happy to share my portfolio", ["Portfolio"])).toBeNull();
  });
});

describe("relationship before business (BeenThere and ShyMarketing, 25 Nov 2026)", () => {
  it("catches a first touch that asks about their business", () => {
    for (const text of [
      "Hi {{first_name}}, thanks for connecting. How are you handling new enquiries at the moment?",
      "Camaran, thanks for connecting. Do most of your clients find you through referrals?",
      "David, thanks for connecting. Do weekend VDP leads ever sit until Monday at your Fremont dealership?",
      "Maureen, curious if NW Orthopaedic Massage has someone covering overnight Instagram DMs. Do you?",
    ]) {
      expect(discoveryQuestion(text), text).toBeTruthy();
      expect(voiceProblems(text, "first_message").join(" ")).toMatch(/before they know you/);
    }
  });

  it("lets a reason to connect, or a question about them, through", () => {
    for (const text of [
      "Hi Tabitha, I work with clinics and saw you help lead Calm Minds Clinic. Open to connecting?",
      "Jesse, how did you get into growth after seven companies?",
      "Hi {{first_name}}, thanks for connecting.",
    ]) {
      expect(discoveryQuestion(text), text).toBeNull();
    }
  });

  it("is not applied to a reply, where asking about their business is the conversation", () => {
    expect(voiceProblems("Do most of your clients come through referrals?", "reply").join(" ")).not.toMatch(/before they know you/);
  });
});

describe("a reply that sells or promises what only the rep can do (ShyMarketing, Nov 2026)", () => {
  it("catches a qualifying question when the move allows no pitch, and only then", () => {
    const text = "That’s a strong referral base. Would having one predictable source beyond referrals be useful?";
    expect(salesQuestion(text)).toBeTruthy();
    expect(voiceProblems(text, "reply", { noPitch: true }).join(" ")).toMatch(/selling question/);
    expect(voiceProblems(text, "reply").join(" ")).not.toMatch(/selling question/);
    expect(salesQuestion("Congrats on the launch. How long did it take?")).toBeNull();
  });

  it("catches a booking, an invite or a referral promised for the rep", () => {
    expect(claimsRepAction("Sorry about that, Rob. I booked the wrong day. I’ll correct the calendar invite.")).toBeTruthy();
    expect(claimsRepAction("I’ll keep your CV in mind and pass it along if something comes up.")).toBeTruthy();
    expect(claimsRepAction("See you then, Rob.")).toBeNull();
    expect(voiceProblems("I’ll correct the calendar invite to match.", "reply").join(" ")).toMatch(/only the rep can do/);
  });
});

describe("a follow-up that asks a silent prospect for their time (audit, 10 Dec 2026)", () => {
  it("is flagged when it asks for a call, a time or a click", () => {
    for (const text of [
      "Open to a 12-minute call next week? {{cta_link}}",
      "Happy to grab 20 minutes if useful.",
      "Worth a quick chat this week?",
      "You can book a time here: {{cta_link}}",
      "Would it help to hop on a call?",
    ]) {
      expect(earlyAsk(text), text).not.toBeNull();
      expect(voiceProblems(text, "follow_up", { template: true }).join(" "), text).toContain("before they have replied");
    }
  });

  it("lets a follow-up ask whether it is relevant", () => {
    for (const text of [
      "Teams like yours often lose weekend inquiries. Would that be useful to look at?",
      "Saw your post on hiring in Austin. Curious how that is going.",
    ]) {
      expect(earlyAsk(text), text).toBeNull();
    }
  });

  it("still lets a reply offer a call, once they have answered", () => {
    expect(voiceProblems("Happy to grab 20 minutes. Does Tuesday work?", "reply").join(" ")).not.toContain("before they have replied");
  });
});

describe("a first touch never probes their business, in any words (audit 10 Dec 2026)", () => {
  // Shapes the word list missed, from notes that went out.
  for (const note of [
    "Hi Sam, saw your practice grow fast. Do you keep payroll covered when a client pays late?",
    "Hi Sam, curious about local search. Do they see your firm when someone asks an AI assistant?",
    "Hi Sam, do you track whether AI assistants mention your brand?",
    "Hi Sam, how is the agency side going, do you lose candidates to faster recruiters?",
  ]) {
    it(`flags: ${note.slice(0, 48)}`, () => {
      expect(voiceProblems(note, "invite_note").join(" ")).toMatch(/business before they know you/);
    });
  }
  for (const note of [
    "Hi Sam, your talk on rural healthcare was sharp. How did you get into hospital admin?",
    "Hi Sam, fellow Austin founder here. How long have you been running the studio?",
    "Hi Sam, would be good to connect with another coach in Denver.",
  ]) {
    it(`allows: ${note.slice(0, 48)}`, () => {
      expect(voiceProblems(note, "invite_note").join(" ")).not.toMatch(/business before they know you/);
    });
  }

  it("a connection note never asks for a chat or a talk either", () => {
    expect(voiceProblems("Hi Sam, fellow founder here. Interested in a brief talk on hiring?", "invite_note").join(" ")).toMatch(
      /asks for their time/,
    );
  });

  it("the second step probes nothing; a later one may", () => {
    const step = "Teams like yours often split new and repeat buyers. Do you run a separate follow-up for paid leads?";
    expect(voiceProblems(step, "follow_up", { template: true, noProbe: true }).join(" ")).toMatch(/business before they know you/);
    expect(voiceProblems(step, "follow_up", { template: true }).join(" ")).not.toMatch(/business before they know you/);
  });
});

describe("the rapport note's own template (audit 10 Dec 2026)", () => {
  it("flags 'caught my eye'", () => {
    expect(voiceProblems("Hi Sam, your post on clinic hiring caught my eye. Would be good to connect.", "invite_note").length).toBeGreaterThan(0);
  });
});
