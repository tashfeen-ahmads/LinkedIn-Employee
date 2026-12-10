import type { ReplyIntent } from "./schemas.js";

/*
 * What a reply may do, decided by what the prospect said, in code.
 *
 * The drafter used to get one instruction for every intent but "interested",
 * and for a meeting campaign it was always handed the calendar and the
 * booking link. So a prospect who wrote "we're old school, when I can convince
 * the owner we can start looking at systems" was answered with a three-feature
 * paragraph and "book a 15-minute walkthrough with me: <link>". Somebody who
 * said "I'll check your calendar and get back to you" got the same paragraph
 * and the same link a second time. A skilled rep does neither: the evidence
 * (Gong's CTA data, practitioners' objection handling) says confirm interest
 * before asking for a meeting, and never push a person who has just told you
 * they are not ready.
 *
 * The prompt says so, and the worker also takes the link and the times away
 * when they are not allowed, so a draft that pitches anyway is held by the
 * link check rather than trusted (rule 30's mechanism, reused).
 */

export interface ReplyMove {
  /** Whether to answer at all. An auto-reply or spam gets nothing. */
  reply: boolean;
  /** Whether the approved offer may be made in this message. */
  pitch: boolean;
  /** Whether the campaign's link (booking or destination) may be sent. */
  link: boolean;
  /** Whether calendar times may be offered. */
  slots: boolean;
  /** What to do, said to the writer. */
  guidance: string;
  /** Set when a person should read this reply before it goes, whatever the mode. */
  holdReason?: string;
  /**
   * Not answered and not worth an email to the owner either: a reaction, a
   * "thanks" that ends an exchange. Every one of these used to be answered
   * (ShyMarketing, Nov 2026: "Rob reacted 👍" got "Talk soon, Rob" six times).
   */
  quiet?: boolean;
}

/**
 * Who is approaching whom, as the conversation read sees it. Only somebody
 * weighing our offer hears it; everybody else came with their own agenda.
 */
export type TheirAgenda =
  | "evaluating_our_offer"
  | "hiring_us"
  | "selling_to_us"
  | "partnership"
  | "networking"
  | "personal"
  | "unclear";

/** What the reply does for each agenda that is not ours. */
const OWN_AGENDA_MOVES: Partial<Record<TheirAgenda, string>> = {
  hiring_us:
    "They are interested in the rep, not in buying: a recruiter, an employer, a client looking to hire. Answer as the rep about the rep, from what you know about them, and answer what they asked. Never pitch the offer.",
  selling_to_us:
    "They are selling their own product or service to us. One short, polite line: thank them, say it is not something we need right now. No pitch, no question, no link.",
  partnership:
    "They propose working together. Respond to their idea itself and ask the one question that shows whether it fits. Never pitch the offer.",
  networking:
    "They want to connect, not to buy. Warm, short, about what they said. Never pitch the offer.",
  personal:
    "Somebody the rep already knows. Short and personal, never sales.",
};

/** They asked to see it, book it, or get the link, in so many words. */
const ASKS_FOR_NEXT_STEP = /\b(link|book|booking|calendar|schedule|slot|time works|times|available|availability|demo|call|meet|zoom|send (it|me|over))\b/i;

/**
 * Our own question asking whether the offer is relevant to them. A follow-up
 * no longer asks for a call or a click before they reply (audit 10 Dec 2026):
 * the last one asks "would a look at how that works be useful?", and a bare
 * "Yes" to that is a yes to the offer. Read only against the rep's message.
 */
const ASKS_RELEVANCE =
  /\b(useful|helpful|relevant|worth (a|it|exploring|looking)|of interest|interested|want to see|like to see|open to|make sense for you|fit for you)\b[^?]{0,80}\?/i;

/**
 * They are not ready yet: somebody else has to agree, or it is for later.
 * "When I can convince the owner we can start looking at systems" was read by
 * the classifier as interested, at 0.86, and answered with a feature list and
 * a booking link. Checked in code as well, as opt-outs are (rule 7).
 */
const NOT_READY =
  /\b(when (i|we) (can|get|have|are)|convinc\w*|run (it|this) (by|past)|check with (my|the|our)|talk (it )?(over )?(with|to) (my|the|our) (boss|owner|partner|wife|husband|team|manager|board)|not (right )?now|not yet|maybe later|down the road|next (year|quarter|month|spring|summer|fall|autumn|winter)|later (this|in the) year|in a few (weeks|months)|no budget|start looking|keep (you|it) in mind|revisit|circle back)\b/i;

/** They already have something that does this: a reason it may not fit, not a yes. */
const ALREADY_HAVE =
  /\b(we (already |currently )?(have|use|run|got) (a|an|our own|someone|something)|already (have|use|using|working with|on)|in-house|in house|do it ourselves|we(?:'re| are) (?:already )?(?:using|working (?:on|with)|running on|on) [a-z0-9])/i;

/**
 * A bare yes or no: the answer to whatever we last asked, and nothing more.
 *
 * "Is Odoo already hosting your onboarding docs?" "Yes" was classified as
 * interested at 0.9, and the reply pitched the one problem the prospect had
 * just said was solved, with a booking link. A one-word answer means what the
 * question meant, so it is buying intent only when our question was the
 * offer of a next step.
 */
const BARE_ANSWER = /^\s*(yes|yeah|yep|yup|ya|yes sir|correct|right|exactly|true|no|nope|nah|not really|sure|ok|okay|k)\s*[.!]*\s*$/i;

/** Wanting to hear more, in their own words. */
const SAYS_INTERESTED =
  /\b(interested|tell me more|learn more|hear more|know more|more (info|information|details)|sounds (good|great|interesting)|love to|keen|let'?s (do|talk|chat)|count me in|i'?m in|go ahead|please send|share (it|more|the|details)|how (does it|do you|much)|what does it cost|pricing|price|what is it|what'?s (it|this|that) (about|for)|what'?s it|what do you (offer|do|sell)|what is (this|the offer))\b/i;

/** What the prospect has told us that changes what may be said, from reading the conversation. */
export interface ConversationFacts {
  /** The problem the offer solves is already handled for them, by their own account. */
  alreadySolved?: boolean;
  /** They described the problem the offer solves (a gap, a delay, a manual step) as theirs. */
  painConfirmed?: boolean;
  /** They asked for the next step themselves, read in any language (the words below are English only). */
  askedForNextStep?: boolean;
  /** They are politely ending the conversation and nothing is left to answer. */
  closing?: boolean;
  /** Our last message to them, which a short answer is an answer to. */
  lastRepMessage?: string;
  /** Who is approaching whom (the conversation read). */
  agenda?: TheirAgenda;
  /** The conversation belongs to a campaign; false for somebody who wrote first. */
  fromCampaign?: boolean;
}

/**
 * Asked to carry on somewhere else: another messenger, a phone number. That
 * is the rep's call, and the commonest shape of a recruiting scam ("before
 * moving to Signal", Palma, 18 Nov 2026), so a person decides.
 */
/**
 * Nothing but a hello. Sunny on Freelancer wrote "Hi" and was asked whether
 * candidate outreach is tracked in his ATS: a stranger's greeting answered
 * with a discovery question. A person says hello back and asks how they can
 * help.
 */
export const GREETING_ONLY =
  /^\s*(hi+|hello|hey+|hiya|yo|greetings|good (morning|afternoon|evening|day)|thanks for (connecting|the connection|the add)|nice to connect)\b[\s,.!:)\-]*([a-z]+[\s,.!:)]*)?$/i;

/*
 * A file only the rep holds: a resume, a CV, a portfolio, a deck.
 *
 * Nora sends text and nothing else. A recruiter on Freelancer asked for the
 * rep's resume and was told "I've attached my resume here", then, when it did
 * not arrive, "Sending it again here" (22 Nov 2026). Nothing was ever
 * attached, and a prospect who is told twice that a file is on its way and
 * never gets it does not reply a third time. So a request for a file is the
 * rep's, always: drafted, held, and the owner told by email.
 */
const FILE_NOUN =
  "(r[eé]sum[eé]s?|cvs?|curriculum vitae|portfolios?|(?:pitch |sales |slide )?decks?|proposals?|brochures?|price ?lists?|rate ?cards?|quotes?|quotations?|invoices?|contracts?|agreements?|case stud(?:y|ies)|one[- ]?pagers?|pdfs?|attachments?|files?|documents?|docs?|w-?9|references|work samples?|samples? of (?:your|the) work|writing samples?|certificates?|credentials)";
/** Asked of us, not described: "we send quotes by hand" is their process, not a request. */
const SEND_VERB = "(?:send|share|attach|forward|email|e-mail|upload|provide|resend|re-send|drop|pass along)";
const FILE_REQUESTS = [
  // "can you please share a copy of your resume", "could you send me the deck"
  String.raw`\b(?:can|could|would|will) you (?:please |kindly |also )?${SEND_VERB}\b[^.?!]{0,60}?\b${FILE_NOUN}\b`,
  // "please share your resume here", "kindly send the proposal"
  String.raw`\b(?:please|kindly|pls) ${SEND_VERB}\b[^.?!]{0,60}?\b${FILE_NOUN}\b`,
  // "send me your CV", "send over the deck", "share your portfolio"
  String.raw`\b${SEND_VERB} (?:me|us|over|across|along)\b[^.?!]{0,40}?\b${FILE_NOUN}\b`,
  String.raw`\b${SEND_VERB}\b[^.?!]{0,30}?\b(?:your|a copy of) (?:\w+ ){0,2}${FILE_NOUN}\b`,
  // "a copy of your resume", "see your portfolio", "do you have a deck"
  String.raw`\b(?:copy of|see|look at|review|read|get|receive) (?:your|the rep's) (?:\w+ ){0,2}${FILE_NOUN}\b`,
  String.raw`\bdo you have (?:a|an|any) (?:\w+ ){0,2}${FILE_NOUN}\b`,
  // "your resume didn't come through"
  String.raw`\byour (?:\w+ ){0,2}${FILE_NOUN}\b[^.?!]{0,40}?(?:\b(?:did ?n[o']?t|did not|has ?n[o']?t|has not|never) (?:come|came|go|went|arrive|get|got) (?:through|over)|\bcan'?t (?:open|see|find)\b|\bplease\b|\?)`,
].map((source) => new RegExp(source, "i"));
/** "It didn't come through", with no file named: the thing they asked for earlier. */
const DID_NOT_ARRIVE = /\b(?:did ?n[o']?t|did not|has ?n[o']?t|has not|never) (?:come|came|go|went|arrive|get|got) (?:through|over)\b|\bcan'?t (?:open|see|find) (?:it|the (?:file|attachment))\b/i;

/**
 * The file a message asks for, or null. Pure. A missing link ("the link did
 * not come through") is not a file: sending a link is something Nora can do.
 */
export function requestedFile(message: string): string | null {
  if (FILE_REQUESTS.some((pattern) => pattern.test(message))) {
    const noun = message.match(new RegExp(String.raw`\b${FILE_NOUN}\b`, "i"));
    return (noun?.[1] ?? "file").toLowerCase();
  }
  if (DID_NOT_ARRIVE.test(message) && !/\blink\b/i.test(message)) return "file";
  return null;
}

/**
 * Somebody hiring the rep asking about the rep's own terms: contract or
 * permanent, rate, salary, availability, location, the next role. Nora was
 * told none of it, and answered anyway: "I'm open to either contract or
 * direct-hire roles, especially in senior product, automation, or AI
 * systems" went to a recruiter on the rep's behalf with nobody having said
 * so. A wrong answer here is the one that loses the placement.
 */
const REP_TERMS =
  /\b(contract|contractor|direct[- ]?hire|perm|permanent|full[- ]time|part[- ]time|salary|compensation|pay range|expected pay|rates?|hourly|day rate|availability|available to start|start date|notice period|relocat\w*|visa|sponsorship|work authori[sz]ation|remote|on[- ]?site|hybrid|next role|next position|looking for in|what (?:kind|type|sort) of (?:role|work|position|job|opportunit\w+)|what you(?:'re| are) looking for)\b/i;

/** Whether somebody hiring the rep asked about the rep's own terms. Pure. */
export function asksRepTerms(message: string): boolean {
  return REP_TERMS.test(message);
}

/**
 * A reaction LinkedIn relays as a message ("Rob reacted 👍"), or nothing but
 * emoji. A person does not answer a thumbs-up.
 */
const REACTION = /^\s*(?:[^\s]+(?:\s+[^\s]+){0,3}\s+reacted\b.*|reacted\b.*|liked (?:your|a) message.*|[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f\s]+)$/iu;

/**
 * A message that only acknowledges: thanks, sounds good, talk soon. It ends an
 * exchange, and answering it starts another ("Thank you" / "You're welcome" /
 * "Likewise" / "Take care" went four rounds with one prospect).
 */
const ACK_ONLY =
  /^\s*(?:(?:ok(?:ay)?|k|great|perfect|awesome|amazing|wonderful|cool|nice|got it|noted|sounds good|sounds great|will do|all good|no worries|no problem|thanks?(?: you)?(?: so much| again| a lot)?|thx|ty|cheers|appreciate (?:it|that|you)|much appreciated|likewise|same to you|you too|talk soon|speak soon|take care|have a (?:great|good|nice) (?:day|week|weekend)|see you(?: then| soon)?)(?:[\s,]+[a-z]+)?[\s,.!)]*){1,3}$/i;

/** Whether a message is only a reaction or an acknowledgement. Pure. */
export function isQuietAck(message: string): boolean {
  const text = message.trim();
  return !text || REACTION.test(text) || (text.length <= 60 && ACK_ONLY.test(text));
}

/**
 * They want to move or cancel a meeting. The meeting is in the rep's
 * calendar, not Nora's: "Sorry, I booked the wrong day. I'll correct the
 * calendar invite" went out under the rep's name and nothing corrected it.
 */
const CHANGE_MEETING =
  /\b(?:reschedul\w*|re-?book\w*|move (?:the|our|it|that) (?:call|meeting|session|chat)|push (?:the|our|it) (?:call|meeting)|cancel(?:led)? (?:the |our |my )?(?:call|meeting|session)|(?:doesn'?t|does not|won'?t|will not) work for me|can'?t make (?:it|the call|the meeting)|booked (?:it )?for \w+day,? which (?:doesn'?t|does not) work)\b/i;

/** They have booked, or are booking, the meeting themselves. */
const THEY_BOOKED =
  /\b(?:i(?:'ve| have)? (?:just )?(?:booked|scheduled|grabbed|picked)|i(?:'ll| will) (?:book|schedule|grab)|(?:booked|scheduled) (?:us|a time|a slot|a call|a session|for)|see you (?:on|then|monday|tuesday|wednesday|thursday|friday)|getting on the call|logging on|on the call)\b/i;

/**
 * They say the meeting is already in the diary, booked on the rep's own link.
 *
 * Narrower than `THEY_BOOKED`, which also shapes a reply to somebody about to
 * book: this one is counted as a meeting, so it takes a finished booking in
 * plain words and nothing that is only a plan ("I'll book next week"), a
 * negation ("haven't booked yet") or a change to a meeting (`CHANGE_MEETING`).
 * A booking made on Calendly or Cal.com reports nothing back (rule 31), and
 * the audit of 10 Dec 2026 found a dozen prospects saying "I booked a time on
 * your calendar" while every funnel read zero meetings.
 */
const BOOKED_DONE = new RegExp(
  [
    // "I booked", "I've just scheduled", "I have booked"
    String.raw`\bi(?:'ve| have)? (?:just |already |now )?(?:booked|scheduled)\b`,
    // "just booked us in", "booked a time", "scheduled a session"
    String.raw`\b(?:booked|scheduled) (?:us|a time|a slot|a call|a session|a meeting|it|in|myself)\b`,
    // "booked on your calendar for Tuesday"
    String.raw`\b(?:booked|scheduled) (?:on|in|into) (?:your|the) (?:calendar|diary|schedule)\b`,
    // "went ahead and grabbed a time on your calendar", "put a time in your calendar"
    String.raw`\b(?:grabbed|picked|took|put|got) (?:us |myself )?(?:a time|a slot|some time|time|us|myself|it) (?:on|in|into) (?:your|the) (?:calendar|diary|schedule)\b`,
    // "I've got a time booked", "I have our meeting scheduled for Monday"
    String.raw`\b(?:have|got) (?:a time|a slot|our meeting|our call|the meeting|the call|a meeting|a call|it) (?:booked|scheduled)\b`,
    // "Booked! Tuesday 15 Dec"
    String.raw`^\s*booked\b`,
    String.raw`\bbooked!`,
  ].join("|"),
  "i",
);
const NOT_BOOKED =
  /\b(?:haven'?t|have not|hasn'?t|didn'?t|did not|not yet|couldn'?t|could not|can'?t|cannot|unable to|tried to|trying to|meant to|going to|will|i'?ll|before i)\b[^.!?]{0,20}\b(?:book|schedul)/i;

/** Whether the words say a meeting has already been booked, by them. */
export function prospectSaysBooked(message: string): boolean {
  if (!BOOKED_DONE.test(message)) return false;
  if (NOT_BOOKED.test(message)) return false;
  return !CHANGE_MEETING.test(message);
}

const MOVE_OFF_LINKEDIN = /\b(signal|whats\s?app|telegram|wechat|viber|text me|my (cell|mobile|phone) (number|is))\b/i;

/**
 * The intent a reply is written for: the classifier's, unless the words say
 * plainly that they are not ready or already covered and they have not asked
 * for the next step themselves.
 */
export function effectiveIntent(intent: ReplyIntent, message: string, facts: ConversationFacts = {}): ReplyIntent {
  // They asked for it, in whatever language: "пришлите ссылку" twice before
  // the link went, because the words above are English.
  if (facts.askedForNextStep && !NOT_READY.test(message) && (intent === "question" || intent === "other")) {
    return "interested";
  }
  if (BARE_ANSWER.test(message) && intent === "interested") {
    const offeredNextStep = Boolean(
      facts.lastRepMessage && (ASKS_FOR_NEXT_STEP.test(facts.lastRepMessage) || ASKS_RELEVANCE.test(facts.lastRepMessage)),
    );
    if (!offeredNextStep) return facts.alreadySolved ? "objection" : "other";
  }
  if ((ASKS_FOR_NEXT_STEP.test(message) || facts.askedForNextStep) && !NOT_READY.test(message)) return intent;
  /*
   * "Interested" is earned by the words, not the warmth (audit 10 Dec 2026).
   * Of 49 campaign messages labelled interested, 24 were: "London", "Both.",
   * "Me", "Да", a fourteen-message chat with no ask in it, a confirmation, a
   * recruiter. Each was sent the offer and the link. Interested now needs
   * them to ask for the next step, say they want to hear more, or give a
   * short yes to our own offer of one; anything else is a question if it
   * asks one, and otherwise just conversation.
   */
  if (intent === "interested" && !NOT_READY.test(message) && !ALREADY_HAVE.test(message) && !facts.alreadySolved) {
    const offered = Boolean(
      facts.lastRepMessage && (ASKS_FOR_NEXT_STEP.test(facts.lastRepMessage) || ASKS_RELEVANCE.test(facts.lastRepMessage)),
    );
    const shortYesToOffer = offered && message.trim().split(/\s+/).length <= 4 && !/^\s*(no|nope|nah|not)\b/i.test(message);
    if (!SAYS_INTERESTED.test(message) && !shortYesToOffer) return message.includes("?") ? "question" : "other";
  }
  const softened = intent === "interested" || intent === "question" || intent === "other";
  if (!softened) return intent;
  if (NOT_READY.test(message)) return "not_now";
  if (ALREADY_HAVE.test(message)) return "objection";
  // Told earlier in the conversation that it is handled, and nothing since
  // asks for the next step: still not a yes.
  if (facts.alreadySolved) return "objection";
  return intent;
}

export function replyMove(
  classified: ReplyIntent,
  message: string,
  context: { linkAlreadySent?: boolean } & ConversationFacts = {},
): ReplyMove {
  const intent = effectiveIntent(classified, message, context);
  const asked = ASKS_FOR_NEXT_STEP.test(message) || context.askedForNextStep === true;
  // An auto-reply or unsolicited selling is answered by nobody, whoever wrote
  // it and on whatever agenda. It was only checked at the end, so a stranger's
  // cold pitch reached the wrote-first branch first and got a reply drafted
  // (New York Life, 29 Nov 2026).
  if (classified === "spam" || classified === "out_of_office") {
    return { reply: false, pitch: false, link: false, slots: false, guidance: "Do not reply." };
  }
  // A thumbs-up, or a "thanks" that closes an exchange, gets nothing back.
  if (isQuietAck(message)) {
    return { reply: false, pitch: false, link: false, slots: false, guidance: "Do not reply.", quiet: true };
  }
  // Moving or cancelling a meeting is the rep's diary, never Nora's promise.
  if (CHANGE_MEETING.test(message)) {
    return {
      reply: true,
      pitch: false,
      link: false,
      slots: false,
      guidance:
        "They want to change or cancel a meeting. Thank them briefly and say the rep will sort the time. Never say you booked, moved, corrected or sent anything.",
      holdReason: "They want to change or cancel a meeting, which only you can do in your calendar, so Nora drafted a reply for you to check.",
    };
  }
  // Booked, or about to be: confirm like a person. The offer was made already.
  if (THEY_BOOKED.test(message)) {
    return {
      reply: true,
      pitch: false,
      link: false,
      slots: false,
      guidance:
        "They have booked or are joining the meeting. One short, warm line. Nothing about the offer, no question, nothing promised about the call.",
    };
  }
  // Moving off LinkedIn is the rep's call before anything else it asks.
  if (MOVE_OFF_LINKEDIN.test(message)) {
    return {
      reply: true,
      pitch: false,
      link: false,
      slots: false,
      guidance: "They want to move the conversation off LinkedIn. Do not agree to it and do not offer times. One short, polite line that keeps the conversation here.",
      holdReason: "They asked to continue on another app or by phone, so Nora drafted a reply for you to decide on rather than sending it.",
    };
  }
  // A file only the rep has. Nora cannot attach one, so nothing it writes
  // can answer this, and saying it is attached is a lie under the rep's name.
  const file = requestedFile(message);
  if (file) {
    return {
      reply: true,
      pitch: false,
      link: false,
      slots: false,
      guidance: `They asked for the rep's ${file}. You cannot attach or send files. Never say it is attached, sent, coming or on its way. One short line thanking them, nothing else.`,
      holdReason: `They asked for your ${file}. Nora cannot send files, so nothing has been sent: send it to them yourself.`,
    };
  }
  // Politely ending it, with nothing asked: one warm line, nothing to sell.
  // A prospect who had sold his store was asked twice whether we could check
  // back, then offered a note to forward to an employer he no longer had.
  if (context.closing && !asked && intent !== "question" && intent !== "referral") {
    return {
      reply: true,
      pitch: false,
      link: false,
      slots: false,
      guidance:
        "They are wrapping the conversation up. One short, warm line that fits what they said. No question, no pitch, no link, nothing to forward, and do not ask again anything you already asked.",
    };
  }
  /*
   * They came with their own agenda: hiring the rep, selling to us, a
   * partnership, networking, or somebody the rep knows. A recruiter wrote
   * "I see you are open to work, let's talk about your background" and was
   * answered with the campaign's pitch (Freelancer, 14 Nov 2026). None of them
   * hears the offer; a call goes only to whoever asked for one, and never to
   * somebody selling to us. A personal conversation is drafted for the rep,
   * never sent on its own.
   */
  if (GREETING_ONLY.test(message.trim())) {
    return {
      reply: true,
      pitch: false,
      link: false,
      slots: false,
      guidance:
        "They only said hello. Say hello back by first name, warmly and briefly, the way a person would (for example: hope your week is going well), and ask how you can help. Nothing about their business, no pitch, no question about their tools or process.",
    };
  }
  /*
   * Somebody who wrote to the rep first, outside any campaign, is not a lead
   * this product found, and is never pitched, sent a link or offered times
   * by a machine: on Palma Nora answered a stranger's message with the
   * offer and a booking time. Answer what they said like a person and leave
   * what happens next to them and the rep.
   */
  if (context.fromCampaign === false) {
    const own = context.agenda ? OWN_AGENDA_MOVES[context.agenda] : undefined;
    const holdsForRep =
      context.agenda === "personal" || context.agenda === "hiring_us" || context.agenda === "partnership";
    return {
      reply: true,
      pitch: false,
      link: false,
      slots: false,
      guidance: `${own ?? ""} They wrote to the rep first. Answer what they actually said, briefly and like a person, and ask how you can help if it is not clear. Never pitch the offer, never send a link, never offer times.`.trim(),
      ...(holdsForRep
        ? {
            holdReason:
              context.agenda === "personal"
                ? "This looks like somebody you already know, so Nora drafted a reply for you to check rather than sending it."
                : "They wrote to you first with a job or a partnership, which is your decision, so Nora drafted a reply for you to check.",
          }
        : {}),
    };
  }
  const own = context.agenda ? OWN_AGENDA_MOVES[context.agenda] : undefined;
  if (own && context.agenda) {
    const mayBook = asked && context.agenda !== "selling_to_us" && context.agenda !== "personal";
    return {
      reply: true,
      pitch: false,
      link: mayBook,
      slots: mayBook,
      guidance: `${own} ${mayBook ? "They asked to talk: agree in a few words and give the way to book." : "No link and no times."}`,
      ...(context.agenda === "personal"
        ? { holdReason: "This looks like somebody you already know, so Nora drafted a reply for you to check rather than sending it." }
        : context.agenda === "hiring_us" && asksRepTerms(message)
          ? {
              holdReason:
                "They asked about your own terms (the kind of role, contract or permanent, rate or availability). Only you can answer that, so Nora drafted a reply for you to check.",
            }
          : {}),
    };
  }
  // They told us how they handle it today and it leaves the gap the offer
  // closes: an opening, not a "check back later". Name the gap, say in one
  // sentence how you help, and ask whether it is worth a look. No link yet.
  if (context.painConfirmed && !context.alreadySolved && !asked && (intent === "other" || intent === "not_now") && !NOT_READY.test(message)) {
    return {
      reply: true,
      pitch: true,
      link: false,
      slots: false,
      guidance:
        "What they described leaves the gap your offer closes. Acknowledge their setup in a few words, point to that one gap as a question or a plain observation, say in one sentence how you help using the approved offer, and ask if it is worth a look. No link and no times until they say yes.",
    };
  }
  // "I'll check your calendar and get back to you" after the link went out is
  // a yes that needs nothing more. Sending the pitch and the link again is
  // what turned a warm prospect's polite answer into a second advert.
  const wantsItAgain = /\b(resend|send (it|that|the link) again|again|lost|can't find|cannot find|didn't get|did not get)\b/i.test(message);
  if (context.linkAlreadySent && (intent === "interested" || intent === "question") && !wantsItAgain) {
    return {
      reply: true,
      pitch: false,
      link: false,
      slots: false,
      guidance:
        "They already have the link and are taking it from here. One short, friendly line. Do not pitch again, do not send the link again, do not ask for anything.",
    };
  }
  switch (intent) {
    case "interested":
      return {
        reply: true,
        pitch: true,
        link: true,
        slots: true,
        guidance:
          "They are open to it. Say what it is for them in one plain sentence, in your own words, using the approved offer. Then the next step: for a meeting, two of the listed times or the link, not both; for a link campaign, the link. Nothing else.",
      };
    case "question":
      return {
        reply: true,
        pitch: asked,
        link: asked,
        slots: asked,
        guidance: asked
          ? "They asked how to see it or when to talk. Answer that directly in one or two short sentences and give the next step they asked for."
          : "Answer exactly what they asked, in one or two short sentences, from the material only. Then at most one easy question back. Do not pitch beyond what answers the question, and do not send a link or times they did not ask for.",
      };
    case "objection":
      return {
        reply: true,
        pitch: false,
        link: false,
        slots: false,
        guidance: context.alreadySolved
          ? "They have told you this is already handled, often with a tool they named. Do not pitch the problem they solved and do not argue. Acknowledge what they use in a few plain words, then ask one specific question about where it falls short for them or what still takes manual work around it, using what you know about that tool. No link, no times."
          : "They have a concern. Do not argue and do not pitch again. Acknowledge it in a few plain words, then ask one question that helps you understand it (cost, timing, fit, or who decides). No link, no times.",
      };
    case "not_now":
      return {
        reply: true,
        pitch: false,
        link: false,
        slots: false,
        guidance:
          "They are not ready. Respect that. No pitch, no feature, no link, no times. Ask once whether it is timing or fit, or whether you may check back in a named month that fits what they said. If someone else decides (an owner, a head office), ask who that is or what they will care about most. Never ask anything you already asked, and never offer something that does not fit their situation.",
      };
    case "referral":
      return {
        reply: true,
        pitch: false,
        link: false,
        slots: false,
        guidance:
          "They pointed you to someone else. Thank them briefly, and ask whether it is fine to mention they suggested it, or the best way to reach that person. If they pointed to themselves, treat it as their answer. No pitch.",
      };
    case "not_interested":
      return {
        reply: true,
        pitch: false,
        link: false,
        slots: false,
        guidance: "They are not interested. Thank them in one short line and close. Nothing else.",
      };
    case "out_of_office":
    case "spam":
      return { reply: false, pitch: false, link: false, slots: false, guidance: "" };
    default:
      return {
        reply: true,
        pitch: false,
        link: asked,
        slots: asked,
        guidance:
          "Reply briefly and naturally to what they actually said, in one or two short sentences, with at most one easy question. No pitch and no link unless they asked for one.",
      };
  }
}
