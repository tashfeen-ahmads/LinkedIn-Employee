# 01 Research: linkedin message requests (receiving side and limits)

Read 2026-12-31. SERP notes: `SERP.md` in this folder. Sending a request is already covered by `/guides/message-someone-on-linkedin-without-connecting`; link to it and do not repeat its steps.

URL prefix for every id below: `https://www.linkedin.com/help/linkedin/answer/`. "Updated" is LinkedIn's own relative text on the day we read it. Labels: **Stated** = on a LinkedIn page. **Not stated** = we looked on the pages listed and LinkedIn does not say.

## Pages read
| Page | Id that worked | Updated | Note |
|---|---|---|---|
| Send, receive, and manage message requests | a552485 | 2 years ago | The main source. Old id 119257 shows the same article |
| Manage the types of messages you receive | a547225 | 3 months ago | Settings path |
| Delivery and typing indicators | a567370 | 3 months ago | Read receipts for message requests |
| Harmful message detection | a1341705 | 10 months ago | Spam filter |
| Use filters and search for messages | a542831 | 1 year ago | Focused, Other, Archived, Spam |
| Manage Focused Inbox | a711117 | 4 years ago | |
| Send messages on LinkedIn | a554575 | 1 year ago | Who can message you |
| Privately message Event attendees | a570508 | 11 months ago | |
| General limits for LinkedIn groups | a544801 | 2 years ago | |
| Recognize and report spam | a1344213 | 5 months ago | |
| Detect and avoid scams in your messages | a1355851 | 4 years ago | |
| Edit or delete a sent message | a550661 | 2 years ago | |
| Understand message indicators | a569649 | 2 years ago | Does not mention message requests |
| Invitations on LinkedIn | a542708 | 5 months ago | Connection invitations, a different thing |
| Replying to a message | 3051 (now a541934) | 5 years ago | Does not cover requests |
| LinkedIn Messaging FAQ | a550206 | not captured | Does not cover requests |
| LinkedIn Messaging overview | a564261 | 5 years ago | Does not cover requests |
| Alternatives to inviting someone | a551295 | 2 years ago | Not useful here |

## Facts by reader question

**What is it, and who can send one?** Stated (a552485, a554575): current coworkers and members of a group you share, when you are not connected. a554575 lists Open Profile and InMail separately and does not call them message requests. Events (a570508): the organizer can privately message attendees without being connected. Attendees can message only attendees they are already connected to, and can no longer send a message request through the event. a570508 does not say whether the organizer's message arrives as a request.

**Where are they?** Stated (a552485).
- Desktop: Messaging > click "[Number] message request(s)" > click a request.
- Mobile: Messaging icon > Message Request icon at the top of the Messaging screen > tap the request.
- Not stated: what shows when there are none. The number in the desktop label suggests the link appears only when a request is waiting, but that is our inference.

**How do I accept?** Stated: open the request and choose Accept, on desktop and mobile. The conversation moves to the main inbox.

**How do I decline?** Stated: you can "privately decline". Not stated: the button name or the steps. The article's steps only show Accept. Do not invent a click path.

**Is the sender told?** Stated: the sender is not notified if you decline.

**Can I get a declined request back?** Stated: yes, "Members can always review the message requests they've declined and accept them."
- Desktop: More icon in the messaging window > Declined message requests > click the request > Accept.
- Mobile: Messaging icon > More icon in the messaging window > Declined message requests > tap the request > Accept.

**Can they see that I read it?** Stated (a567370): for message requests, read receipts appear only after the recipient accepts. So opening one without accepting shows no read receipt. After you accept, receipts follow the Delivery and typing indicators setting. If it is off, nobody in the conversation sees them, including you. InMail senders never see read receipts.
- Path, desktop: Me > Settings & Privacy > Data privacy > Messaging experience > Delivery and typing indicators. Mobile: profile photo > Settings & Privacy > Data privacy > the same item.

**What does "accepted" mean? Are we connected?** Stated: accepting continues the conversation and moves it to the main inbox. Not stated in so many words: that you are not connected. a542708 describes becoming 1st-degree connections as the result of accepting an invitation, and a552485 mentions no connection. Safe wording: "LinkedIn describes accepting as continuing the conversation. Connecting is a separate invitation." Also not stated: whether or how the sender is told you accepted. Read receipts starting to appear is the only documented signal.

**Attachments.** Stated: attachments cannot be sent in message requests. a552485 does not say what changes after you accept.

**Notifications.** Stated: "You'll be notified if you receive a message request." Not stated: push, email or badge, or a switch for this alone.

**Limits.**
- Stated (a544801): group admins can send up to 50 new message requests a day to unconnected members of their group.
- Stated: LinkedIn may limit messages to people you are not connected to (a552485), and limits how many messages a member can send in a period (a554575). No number on either page.
- Not stated: a daily, weekly or monthly number for ordinary group members, coworkers or event organizers, or any cap on how many you can receive.

**Do requests expire?** Not stated anywhere we read. Do not borrow the six-month rule for connection invitations.

**Turning them off.** Stated (a547225): you can turn each message type on or off. You cannot stop messages from 1st-degree connections, but you can block a member. Only Premium members can manage Open Profile messages.
- Desktop: Me > Settings & Privacy > Data privacy > Messages, under Who can reach you > toggle each type.
- Mobile: profile photo > Settings & Privacy > Data privacy > Messages, under Who can reach you > toggle each type.
- The page does not name a "Message requests" toggle. Guideflow (vendor, March 2026) says there is one. Not confirmed by LinkedIn's text.

**Focused, Other, Spam.** Stated (a542831): Messaging > inbox category dropdown > Focused, Other, Archived or Spam, on desktop and mobile. The InMail filter shows messages from people who are not direct connections. Message requests are not listed as a category or filter. Focused and Other sort messages by relevance (a711117). LinkedIn does not say that requests land in Other.

**Spam filter.** Stated (a1341705): when harmful message detection is on and flags a message from someone you have had no messages with before, it goes directly to the spam folder. The page does not mention message requests, so applying this to them is a reasonable inference, not a stated fact. Toggle: Me > Settings & Privacy > Data privacy > Harmful message detection. Not stated: how long spam is kept, or how to move a message out of it.

**Reporting.** Stated (a1344213), desktop: Messaging > select the conversation > More icon > Report this conversation > choose a reason > Submit. The mobile steps on that page are for the mobile browser, not the app. The member is not told who reported them, and the conversation leaves your inbox. The page does not mention message requests, so whether the same menu shows before you accept is not confirmed.

## Why a request disappeared
LinkedIn has no page on this. Each cause below rests on a documented behaviour; say "check these", not "this is why".
1. You accepted it: it is in the main inbox (a552485). Check Focused and Other.
2. You declined it: More > Declined message requests (a552485).
3. It was flagged: check Spam (a1341705, a542831). Inference for requests.
4. You reported it: it leaves the inbox (a1344213).
5. The sender deleted it: a sent message can be deleted within 60 minutes and is removed for everyone, leaving a "This message has been deleted" note (a550661). LinkedIn does not say how that looks inside a pending request.
6. It was a connection invitation, not a message request: look in My Network > Invitations > Show all, Focused or Other (a542708). LinkedIn may not notify you about invitations in Other.

Do not list expiry as a cause.

## Conflicts
| Topic | Source A | Source B | Use |
|---|---|---|---|
| Event attendees | Waalaxy and Lilach Bullock: attendees can be messaged | a570508: attendees can no longer send a request | LinkedIn |
| Where requests are, desktop | Waalaxy, and Goodman's 2020 article: "..." menu > Message Request Inbox | a552485: "[Number] message request(s)" in Messaging | LinkedIn first. The menu route may still help, but is not in the current help text |
| Settings tab | Guideflow: Visibility | a547225: Data privacy | LinkedIn |
| Group request cap | A search tool summary said the groups page lists 10 a month to non-connections; older posts say 15 | The live a544801 page has no such row | No number for ordinary members |
| After a decline | Waalaxy: later messages will not be seen | Not on LinkedIn's page | Leave out |
| Weekly cap | Waalaxy: about 100 messages a week on a free account | LinkedIn gives no number | Leave out |

LinkedIn's own request article is two years old by its label, so button names may have moved. We did not check them in a logged-in account.

## Do not use
- Any numeric limit except the group admin 50 a day.
- An expiry period. A named Decline button. "You are now connected."
- "Requests go to Other", or "LinkedIn tells the sender when you accept".
- Read receipt claims without "after you accept".

## New from October to December 2026
We found no confirmed change to message requests in these months. Three searches returned no LinkedIn announcement. LinkedIn's label puts two relevant pages (a547225, a567370) at "3 months ago", so they were edited around September or October 2026; what changed is unknown. A search summary of SocialBee's updates page mentioned a new mobile interface rollout dated 12 October 2026. That page blocked our read, so do not cite it.
