# Cold rating: /guides/linkedin-reply-rate (round 1, 25 December 2026)

Verdict: FAIL on the 90 bar. Accuracy is the blocker, and it starts in the opening paragraph. The rest is close.

| Dimension | Score | Why |
|---|---|---|
| Answers fast | 88 | Numbers in the first 65 words, but two of the three are mislabelled (must-fix 1) |
| Information gain | 94 | Benchmarks sorted by denominator, one batch counted three ways, ranges by sample size, maths run backwards |
| Accuracy | 80 | Arithmetic is clean. Denominators get mixed in the lede, one benchmark label is wrong, one claim about Nora does not match the code |
| Flow | 93 | Logical order, each section hands over to the next |
| Voice | 90 | One clear person. The "X, not Y" pattern is used too often |
| Title and meta | 95 | Title keyword first, description 151 characters, one promise |
| Zero overlap | 95 | Only stray six-word matches with the five siblings, no copied passage, no contradiction in advice |

## Must fix

1. **Lede.** "In a typical cold campaign, about one in five of the people who accept your request will reply, and one in three is strong. Count every message instead of every person and the same campaign shows about 10%, so find out how a number was counted before you compare yours with it."
   - "One in three is strong" is the 33.33% line for conversations started. For people who accepted, the same study puts strong at 28.89%.
   - "The same campaign shows about 10%" is false. The 10.4% is another company's data on other campaigns. The page's own batch goes from 17.9% to 6.5%.
   - The study does not say its campaigns were cold.
   - Replace with: "In a typical campaign, a little under one in five of the people who accept your request will reply, and close to three in ten is strong. Averages counted per message run lower, at about 7% to 10%, so find out how a number was counted before you compare yours with it."

2. **Benchmark table, row 3.** "Messages sent, follow-ups included | 10.4% | 6.7 million messages, May 2025 to April 2026". The study's method says these messages also include group messages, event messages, InMails and emails.
   - Replace the label with: "All outbound messages, including follow-ups, InMails and some emails".

3. **FAQ, still working.** "Yes, for messages after somebody accepts. In the largest dataset we found, that rate stayed between 10% and 11% all year." Same mixed metric as item 2, and it is not the largest dataset on the page: another row has 15.1 million contacts.
   - Replace with: "Yes. Across 6.7 million outbound messages, the reply rate held between 10% and 11% from May 2025 to April 2026. Replies to the note on a connection request fell over the same months, from 3.5% to 2.2%."

4. **Weak and strong lines.** "Under about 13% of conversations is weak. Over 33% is strong." Correct for conversations, but the page tells readers to count accepted connections and never gives that pair.
   - Replace with: "Per conversation, under about 13% is weak and over 33% is strong. Per accepted connection, the lines are about 10% and 29%."

5. **Nora's target.** "Nora marks a campaign as on target at 15% of the people who accepted. That sits a little under the published median on purpose: it is a line for spotting trouble, not a prize." In the code the 15% check is shown for the workspace total and per strategy (`apps/web/src/app/app/analytics-section.tsx`), not per campaign. Nothing in `funnel.ts` or the product spec says it was set against a published median.
   - Replace with: "Nora marks a strategy as on target once 15% of the people who accepted have replied. That is a little under the published median, so treat it as a floor."

6. **Follow-up evidence.** "In the 2025 study, messages to people already connected got 8.7% on the first one and another 3.5% on the later ones. Stop after a single message and you give up more than a quarter of the answers." The figures and the 29% share are right, but this is the campaign type aimed at existing connections, not the invite-then-message workflow this guide is about. The same study has that workflow: 4.0% on the first action, 4.0% on later ones, 7.9% in total.
   - Replace with: "In the 2025 study, campaigns that messaged people who were already connected got 8.7% on the first message and another 3.5% on the later ones. Stop after one and you give up more than a quarter of the answers. In campaigns that began with a connection request, about half of all replies came after the first step."

## Nice to have

- "It is still useful, because it shows the level at which LinkedIn starts to treat messages as unwanted." This is our inference. Try: "It is still a useful marker for how low LinkedIn will let a response rate go."
- "Fall short and stay there, and bulk InMail is switched off for two weeks." Correct, but add the steps: a warning period, then a grace period.
- The 2025 study states "replies divided by messages sent", yet describes its volume as contacts and adds first and later replies into one total, which suggests a per-contact count. One clause under the table would cover it: "the study says it divides by messages, though it reports its size in contacts".
- "This changes no percentage, and it is worth more than all of the above." Unsupported ranking. Try "and it is often the quickest win here."
- Trim a few contrast lines: "a normal result, not a poor one", "Count people, not messages". Item 5 removes one.
- United States row: add that the study treats 6% as the US baseline. It supports the closing line of that section.

## What was checked

- **Batch:** 56 + 51 + 48 = 155 messages; 10/56 = 17.9%, 10/155 = 6.5%, 10/200 = 5%. Correct.
- **Wilson, z = 1.96:** 2/10 = 5.7 to 51.0; 9/50 = 9.8 to 30.8; 18/100 = 11.7 to 26.7; 36/200 = 13.3 to 23.9. All four rows correct after rounding.
- **Meetings:** 16 / 0.18 = 88.9; / 0.28 = 317.5, so 318 invitations; at 24%, 238.1, so 239. Saving 79. Correct.
- **Benchmarks:** all three origin pages fetched. 22.22%, 18.10%, 13.37%, 33.33%, 10.4%, 3.0%, 3.5% to 2.2%, 7.2%, 12.2%, 8.7% and 3.5%, 8.2% against 5.3%, the role and country figures, 4.2% to 10.5% by industry, 17 countries and 5.3 million US contacts all match. Labels are the problem, not digits.
- **LinkedIn Help:** all three pages fetched and read. 13% on 100 InMails per 14 days, first 30 days, Not Interested, quick replies counting as responses, and credit back within 90 days are all stated there. The restriction (improvement) period follows a warning and a grace period; its two-week length is taken from the brief, as my extract cut off before it.
- **Nora:** replied over accepted, minimum of 10, 15% target, hourly check, 20 to 90 minutes and working hours match the code. The exception is item 5.
- **Overlap:** six-word matching against the five sibling guides found under 0.5% each, mostly the sentence about hourly checks. The note guide reports the same 25.3% and 27.6% study and agrees with this page.
