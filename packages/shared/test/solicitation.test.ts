import { describe, expect, it } from "vitest";
import { readsAsSolicitation, strangerIsSoliciting } from "../src/solicitation.js";

describe("somebody selling to the rep (rule 77)", () => {
  it("reads recruiters, vendors, events and networking circles from New York Life's inbox", () => {
    for (const text of [
      "I just came across your profile and think you'd be a good match for our team at Bankers Life. We have some career opportunities",
      "My client has a unique opportunity for successful life insurance/ financial advisors",
      "I'm so excited to see you're joining us for our January 20 webinar",
      "I'm reaching out on behalf of FACTO, our International Chamber of Commerce.",
      "Is your organization looking to move from batch processing to real-time data streaming?",
      "My team and I specialize in multifamily financing for JPMChase.",
      "I wanted to reach out about a paid research opportunity related to your experience",
      "our monthly virtual Nurture & Networking circle",
    ]) {
      expect(readsAsSolicitation(text), text).toBe(true);
    }
  });

  it("never reads a buyer's question as one", () => {
    for (const text of [
      "Hi Anita, we just had our second baby. What would term life cost for both of us?",
      "Can we book a call about coverage for my practice?",
      "Thanks for connecting!",
      "Hows Friday looking?",
    ]) {
      expect(readsAsSolicitation(text), text).toBe(false);
    }
  });

  it("judges a later warm message by the thread's opening pitch", () => {
    expect(
      strangerIsSoliciting({
        modelSaysSolicitation: false,
        opening: "We have some career opportunities for advisors",
        latest: "Hows Friday looking, Anita?",
      }),
    ).toBe(true);
    expect(strangerIsSoliciting({ modelSaysSolicitation: false, opening: null, latest: "What would it cost?" })).toBe(false);
    expect(strangerIsSoliciting({ modelSaysSolicitation: true, opening: null, latest: "Hi" })).toBe(true);
  });
});
