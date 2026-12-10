import { describe, expect, it } from "vitest";
import { asksRepTerms, effectiveIntent, prospectSaysBooked, replyMove, requestedFile } from "../src/reply-playbook.js";

describe("replyMove", () => {
  it("lets somebody interested hear the offer and get the next step", () => {
    const move = replyMove("interested", "sounds good, tell me more");
    expect(move).toMatchObject({ reply: true, pitch: true, link: true, slots: true });
  });

  it("gives somebody not ready no pitch, no link and no times", () => {
    const move = replyMove("not_now", "when I can convince the owner we can start looking at systems");
    expect(move).toMatchObject({ reply: true, pitch: false, link: false, slots: false });
  });

  it("answers a question without a link unless they asked for one", () => {
    expect(replyMove("question", "does it work with Jobber?").link).toBe(false);
    expect(replyMove("question", "can you send me the link?").link).toBe(true);
  });

  it("does not send the link again to somebody who already has it", () => {
    const move = replyMove("interested", "I'll check your calendar and get back to you", { linkAlreadySent: true });
    expect(move).toMatchObject({ pitch: false, link: false, slots: false });
    // Unless they say they lost it.
    expect(replyMove("interested", "can you resend the link?", { linkAlreadySent: true }).link).toBe(true);
  });

  it("does not answer an auto-reply or spam", () => {
    expect(replyMove("out_of_office", "away until Monday").reply).toBe(false);
    expect(replyMove("spam", "buy followers").reply).toBe(false);
  });

  it("never pitches into an objection", () => {
    expect(replyMove("objection", "too expensive for us")).toMatchObject({ pitch: false, link: false });
  });
});

describe("a yes to our relevance question is a yes (audit 10 Dec 2026)", () => {
  // The last follow-up no longer asks for a call; it asks whether a look would
  // be useful. A bare "Yes" to that has to earn the offer and the link.
  const asked = "Would a look at how that works be useful for you?";
  it("counts a bare yes to it as interest", () => {
    expect(effectiveIntent("interested", "Yes", { lastRepMessage: asked })).toBe("interested");
    expect(effectiveIntent("interested", "Sure!", { lastRepMessage: "Would that be relevant for your team?" })).toBe("interested");
  });
  it("still reads a bare yes to some other question as an answer, not interest", () => {
    expect(effectiveIntent("interested", "Yes", { lastRepMessage: "Are you based in London?" })).toBe("other");
  });
  it("a relevance word that asks nothing is not an offer", () => {
    expect(effectiveIntent("interested", "Yes", { lastRepMessage: "Thought it might be useful. Have a good week." })).toBe("other");
  });
});

describe("effectiveIntent: the words win over a warm misreading", () => {
  // Both are real replies this deployment received and misread.
  it("reads a not-yet as not_now even when the classifier said interested", () => {
    const allyson =
      "We are okd school right now manually answering questions yhe next day. I have recently brought AI ti the owners attention.  When I can convince him it will increase our traffic flow we can start looking at systems";
    expect(effectiveIntent("interested", allyson)).toBe("not_now");
    expect(replyMove("interested", allyson)).toMatchObject({ pitch: false, link: false, slots: false });
  });

  it("reads 'we already have one' as an objection, not a pleasantry", () => {
    const paul = "Hi Igor, I appreciate the connection. We currently have an AI program that answers our after hours inquiries.";
    expect(effectiveIntent("other", paul)).toBe("objection");
  });

  it("leaves a real yes alone", () => {
    expect(effectiveIntent("interested", "Sure, send me the link")).toBe("interested");
    expect(effectiveIntent("interested", "Sounds good, what times work this week?")).toBe("interested");
  });

  it("never turns a no into something softer", () => {
    expect(effectiveIntent("not_interested", "not right now, and please don't follow up")).toBe("not_interested");
  });
});

describe("a short answer means what our question meant", () => {
  // Muhammad, on a live campaign: "No we are working on odoo", then "Yes" to
  // "Is Odoo already hosting your onboarding docs?" The classifier read the
  // Yes as interested at 0.9 and the reply pitched the solved problem with a
  // booking link.
  const ourQuestion = "Good to know. Is Odoo already hosting your onboarding docs for the franchise and acquisition deals?";

  it("is never a yes to buying when our question did not offer a next step", () => {
    expect(effectiveIntent("interested", "Yes", { lastRepMessage: ourQuestion })).toBe("other");
    expect(replyMove("interested", "Yes", { lastRepMessage: ourQuestion })).toMatchObject({ pitch: false, link: false, slots: false });
  });

  it("is an objection when the read says the problem is already handled", () => {
    const move = replyMove("interested", "Yes", { lastRepMessage: ourQuestion, alreadySolved: true });
    expect(move).toMatchObject({ pitch: false, link: false, slots: false });
    expect(move.guidance).toMatch(/already handled/);
  });

  it("is a yes when our question was the offer of a next step", () => {
    expect(effectiveIntent("interested", "Yes", { lastRepMessage: "Want me to send the link over?" })).toBe("interested");
  });

  it("reads naming the system they are on as already covered", () => {
    expect(effectiveIntent("other", "No we are working on odoo")).toBe("objection");
  });

  it("keeps a problem solved earlier in the conversation solved, until they ask for the next step", () => {
    expect(effectiveIntent("interested", "Sounds good", { alreadySolved: true })).toBe("objection");
    expect(effectiveIntent("interested", "Ok send me the link", { alreadySolved: true })).toBe("interested");
  });
});

describe("what the conversation read decides", () => {
  it("sends the link to somebody who asked for it in another language", () => {
    // "Пришлите ссылку" was asked twice before the link went.
    const move = replyMove("question", "Пришлите ссылку на тюнер, чтобы я смог посмотреть", { askedForNextStep: true });
    expect(move).toMatchObject({ link: true, pitch: true });
  });

  it("still sends the link to somebody wrapping up who asked for it in another language", () => {
    const move = replyMove("not_now", "Спасибо, пришлите ссылку", { closing: true, askedForNextStep: true });
    expect(move.guidance).not.toMatch(/wrapping the conversation up/);
  });

  it("ends warmly with nothing to sell when they are wrapping up", () => {
    // Santosh had sold his store: asked twice whether we could check back,
    // then offered a note to forward to an employer he no longer had.
    const move = replyMove("not_now", "That's fine.", { closing: true });
    expect(move).toMatchObject({ reply: true, pitch: false, link: false, slots: false });
    expect(move.guidance).toMatch(/No question/);
  });

  it("treats a described gap as an opening, not a check-back", () => {
    // VinSolutions sends an auto email overnight and a person replies next morning.
    const adam = "Igor we use Vin Solutions any over night leads get a auto email and then are responded to by a sales person the following morning.";
    const move = replyMove("not_now", adam, { painConfirmed: true });
    expect(move).toMatchObject({ pitch: true, link: false, slots: false });
  });

  it("never pitches a confirmed gap to somebody who said they are not ready", () => {
    expect(replyMove("not_now", "Maybe next quarter", { painConfirmed: true })).toMatchObject({ pitch: false, link: false });
  });
});


describe("somebody who came with their own agenda (16 Nov 2026)", () => {
  it("a recruiter is not pitched, and is given the way to book when they asked to talk", () => {
    const move = replyMove("interested", "I see you are open to work. Lets schedule a zoom call.", { agenda: "hiring_us" });
    expect(move).toMatchObject({ reply: true, pitch: false, link: true });
    expect(move.holdReason).toBeUndefined();
  });

  it("somebody selling to us gets no pitch and no link, even when they ask for a call", () => {
    expect(replyMove("interested", "Can we book a call to show you our SEO service?", { agenda: "selling_to_us" })).toMatchObject({
      pitch: false,
      link: false,
      slots: false,
    });
  });

  it("partnership and networking get no link unless they asked", () => {
    expect(replyMove("interested", "Would love to explore a referral partnership", { agenda: "partnership" }).link).toBe(false);
    expect(replyMove("interested", "Great to connect!", { agenda: "networking" })).toMatchObject({ pitch: false, link: false });
  });

  it("somebody the rep knows is drafted for the rep", () => {
    expect(replyMove("other", "Hey, how was the trip?", { agenda: "personal" }).holdReason).toBeTruthy();
  });

  it("a buyer still hears the offer", () => {
    expect(replyMove("interested", "Sounds good, tell me more", { agenda: "evaluating_our_offer" }).pitch).toBe(true);
  });
});

describe("what is the rep's own decision (18 Nov 2026)", () => {
  it("a request to move to another app is held for a person, whoever asks", () => {
    const move = replyMove("interested", "Before moving to Signal, please send your CV", { agenda: "hiring_us", fromCampaign: true });
    // Named for what it is, ahead of the CV it also asks for.
    expect(move.holdReason).toMatch(/another app or by phone/);
    expect(move).toMatchObject({ link: false, slots: false });
  });

  it("a stranger's job or partnership offer is drafted for the rep; on a campaign it is answered", () => {
    expect(replyMove("interested", "We are recruiting executives", { agenda: "hiring_us", fromCampaign: false }).holdReason).toBeTruthy();
    expect(replyMove("interested", "Let's collaborate", { agenda: "partnership", fromCampaign: false }).holdReason).toBeTruthy();
    expect(replyMove("interested", "Let's schedule a zoom call", { agenda: "hiring_us", fromCampaign: true }).holdReason).toBeUndefined();
    expect(replyMove("interested", "We sell SEO", { agenda: "selling_to_us", fromCampaign: false }).holdReason).toBeUndefined();
  });
});

describe("hello, and somebody who wrote first (22 Nov 2026)", () => {
  it("a bare hello is answered with a hello and how can I help, never a question about their business", () => {
    for (const hi of ["Hi", "Hi ", "hello!", "Hey Sam", "Good morning", "Thanks for connecting!"]) {
      const move = replyMove("other", hi, { fromCampaign: true });
      expect(move).toMatchObject({ pitch: false, link: false, slots: false });
      expect(move.guidance).toContain("how you can help");
    }
    expect(replyMove("interested", "Hi, how much does it cost?", {}).guidance).not.toContain("only said hello");
  });

  it("somebody who wrote first is never pitched, linked or booked, even when they ask", () => {
    expect(replyMove("interested", "Can we book a call?", { fromCampaign: false, askedForNextStep: true })).toMatchObject({
      pitch: false,
      link: false,
      slots: false,
    });
  });
});

describe("a request for a file Nora cannot send (Freelancer, 22 Nov 2026)", () => {
  it("is read from the recruiter's own words", () => {
    expect(requestedFile("Can you please share a copy of your resume and let me know what you are looking for?")).toBe("resume");
    expect(requestedFile("Perfect! Yes, please share your resume here and I'll take a look.")).toBe("resume");
    expect(requestedFile("Your resume didn't come through, can you send it again?")).toBe("resume");
    expect(requestedFile("Could you send me the deck?")).toBe("deck");
    expect(requestedFile("Do you have a case study?")).toBe("case study");
    expect(requestedFile("Send me your CV")).toBe("cv");
    expect(requestedFile("It didn't come through")).toBe("file");
  });

  it("is never their own process described, or a link", () => {
    expect(requestedFile("We send quotes to customers by hand and track invoices in a spreadsheet.")).toBeNull();
    expect(requestedFile("We already have a system for our documents.")).toBeNull();
    expect(requestedFile("Can I send you our proposal?")).toBeNull();
    expect(requestedFile("The link didn't come through")).toBeNull();
    expect(requestedFile("Sure, send it over")).toBeNull();
  });

  it("is held for the rep on any intent, with nothing to pitch, link or book", () => {
    for (const intent of ["interested", "question", "other"] as const) {
      const move = replyMove(intent, "Please share your resume here.", { fromCampaign: true, agenda: "hiring_us" });
      expect(move).toMatchObject({ reply: true, pitch: false, link: false, slots: false });
      expect(move.holdReason).toContain("resume");
      expect(move.guidance).toContain("cannot attach");
    }
  });
});

describe("somebody hiring the rep asking about the rep's own terms", () => {
  it("is held on a campaign: only the rep knows contract or perm", () => {
    expect(asksRepTerms("Are you looking for contract or direct-hire/perm?")).toBe(true);
    const move = replyMove("question", "Are you looking for contract or direct-hire/perm?", { fromCampaign: true, agenda: "hiring_us" });
    expect(move.holdReason).toContain("your own terms");
  });

  it("is answered when they ask nothing about the rep's terms", () => {
    const move = replyMove("question", "What kinds of projects have you built?", { fromCampaign: true, agenda: "hiring_us" });
    expect(move.holdReason).toBeUndefined();
  });

  it("is a buyer's ordinary question when the agenda is our offer", () => {
    const move = replyMove("question", "Is it remote friendly?", { fromCampaign: true, agenda: "evaluating_our_offer" });
    expect(move.holdReason).toBeUndefined();
  });
});

describe("spam and auto-replies (New York Life, 29 Nov 2026)", () => {
  it("are answered by nobody, whoever wrote them and on whatever agenda", () => {
    for (const intent of ["spam", "out_of_office"] as const) {
      expect(replyMove(intent, "We do multifamily financing, can we set up a call?", { fromCampaign: false }).reply).toBe(false);
      expect(replyMove(intent, "We do SEO, can we book a call?", { fromCampaign: true, agenda: "selling_to_us" }).reply).toBe(false);
      expect(replyMove(intent, "Hi", { fromCampaign: false }).reply).toBe(false);
    }
  });
});

describe("what a person does not answer, and what is the rep's (ShyMarketing, Nov 2026)", () => {
  it("never answers a reaction or a closing thanks, and says so quietly", () => {
    for (const text of ["Rob reacted 👍", "👍", "Thank you", "Likewise, Ronald", "Thanks so much, sir. Talk soon", "Perfect"]) {
      const move = replyMove("other", text, { fromCampaign: true });
      expect(move.reply, text).toBe(false);
      expect(move.quiet, text).toBe(true);
    }
    expect(replyMove("question", "Thanks! How much is it?", { fromCampaign: true }).reply).toBe(true);
    expect(replyMove("other", "Yes", { fromCampaign: true }).reply).toBe(true);
  });

  it("holds a request to move or cancel a meeting for the rep", () => {
    const move = replyMove("interested", "Hey, I see you booked it for Saturday, which doesn't work. Can we do Thursday?", { fromCampaign: true });
    expect(move.holdReason).toMatch(/change or cancel a meeting/);
    expect(move).toMatchObject({ pitch: false, link: false, slots: false });
  });

  it("confirms a meeting they booked without pitching again", () => {
    const move = replyMove("interested", "Sounds good. I just scheduled a session 12/11. Thanks!", { fromCampaign: true });
    expect(move).toMatchObject({ reply: true, pitch: false, link: false, slots: false });
    expect(move.holdReason).toBeUndefined();
  });
});

describe("prospectSaysBooked (audit, 10 Dec 2026)", () => {
  it("counts a booking they say is done, in the words prospects actually used", () => {
    for (const said of [
      "I booked a time on your calendar for January 7",
      "I just scheduled a session 12/11",
      "Booked! Tuesday 15 Dec",
      "Great, just booked us in for Monday",
      "I've booked a slot for Thursday at 2pm",
      "Put a time in your calendar for next week",
      "Hi! I went ahead and grabbed a time on your calendar. Looking forward to meeting you",
      "Hi, I've got a time booked. Looking forward to our conversation.",
      "Hi, booked on your calendar for Tuesday, December 8 at 15:00 Paris time",
      "Thank you! I have our meeting scheduled for Monday and am looking forward to it",
      "I just booked a time, I'm looking forward to it!",
    ]) {
      expect(prospectSaysBooked(said), said).toBe(true);
    }
  });

  it("does not count a plan, a negation, a change or a question", () => {
    for (const said of [
      "I'll book a time next week",
      "I haven't booked yet",
      "I tried to book but the page would not load",
      "I booked for Tuesday, which doesn't work for me now, can we move it?",
      "I need to reschedule the call I booked",
      "Can I book a time?",
      "Sounds interesting, send me the link",
      "We booked record revenue last year",
      "I'll get something booked for us in your calendar. Thanks!",
      "I'm pretty booked through the remainder of the year",
      "I can book you in directly for tomorrow at 3pm",
      "I'll take a look at your calendar and get something scheduled for next week",
      "We'll schedule a date and time on your calendar shortly.",
      "Sounds good. Tied up ATM but will use your link to rebook",
      "Before I book, is there any cost on my side?",
      // The booking words are there; the negation is what stops them.
      "I still haven't booked a slot, sorry",
      "I have not booked a time yet",
      "Not yet booked a call, will do tomorrow",
    ]) {
      expect(prospectSaysBooked(said), said).toBe(false);
    }
  });
});

describe("interested is earned by the words (audit 10 Dec 2026)", () => {
  const asked = "Would a look at how that works be useful?";
  for (const m of ["London", "Both.", "Me", "Да", "No I don't", "Thanks, see you then", "We mostly hire through agencies these days"]) {
    it(`"${m}" is not a yes to the offer`, () => {
      expect(effectiveIntent("interested", m, {})).not.toBe("interested");
    });
  }
  it("a question back is a question", () => {
    expect(effectiveIntent("interested", "Sure, what would you like to discuss?", {})).toBe("question");
  });
  for (const m of ["I'm interested in learning more", "Sounds good, tell me more", "Send me the link", "how much is it?"]) {
    it(`"${m}" stays interested`, () => {
      expect(effectiveIntent("interested", m, {})).toBe("interested");
    });
  }
  it("a short yes to our offer of a next step is a yes", () => {
    expect(effectiveIntent("interested", "For sure!", { lastRepMessage: asked })).toBe("interested");
    expect(effectiveIntent("interested", "For sure!", {})).toBe("other");
  });
  it("the conversation read can still say they asked, in any language", () => {
    expect(effectiveIntent("interested", "Да, давайте", { askedForNextStep: true })).toBe("interested");
  });
});

describe("asking what the offer is counts as interest", () => {
  it("'sure, what is it?' stays interested", () => {
    expect(effectiveIntent("interested", "sure, what is it?", {})).toBe("interested");
  });
});
