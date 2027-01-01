# 06 Playbook check: /pricing, launch prices

Gatekeeper, 1 January 2027, branch pricing-0101 at c19b85a. Checked on a fresh build.

The page and code pass. What fails is outside the branch: the member price can't be given in production yet.

## Blocker
**The page promises a price production can't check.** `POST https://api.referralnova.com/api/v1/partner/nora/member` answers 404. Referral Nova's live commit (70dd604) already contains the route, and the route answers 404 only when `NORA_MEMBER_CHECK_SECRET` is unset there. With no working check, a member would see and pay $49 or $79 while /pricing says $29 or $59.

Before the web deploy:
1. Set the same `NORA_MEMBER_CHECK_SECRET` (32 characters or more) on Referral Nova's API and on Nora's worker. The address above should then answer 401 without the secret.
2. On the worker, confirm the four public price ids are the new $49, $490, $79 and $790 prices. If they are still the October ids, the site says $49 and Stripe charges $99.
3. On the worker, set the four member price ids, `STRIPE_PORTAL_CONFIG` and `STRIPE_PORTAL_MEMBER_CONFIG`. Without the first portal id, Nora customers open Stripe's default portal, which is Referral Nova's.
4. Deploy the worker, then open the billing page as a Referral Nova member (expect $29 and $59) and as a non-member (expect $49 and $79). Open Stripe checkout from each and read the amount.

Items 2 and 3 were not checked: I had no view of the worker's settings. They are also absent from `render.yaml`, so they have to be set by hand.

## Prices
| Check | Result | Evidence |
|---|---|---|
| Pro $49 / $490, Autopilot $79 / $790 | PASS | `plans.ts`, built page, `stripe-prices.mjs` amounts |
| Members $29 / $290 and $59 / $590 | PASS | Same |
| Yearly per month | PASS | $40.83, $65.83; members $24.17, $49.17; old $82.50, $149.17 |
| Savings | PASS | $98 and $158, two months each; members 41% and 25% less, the same on yearly |
| Old prices 99, 179, 990, 1790 | PASS | For Nora, only the struck-through "Was" figures. Every other 99 is a competitor's price |
| FAQ and page text | PASS | Read from `plans.ts` |
| Schema | PASS | Only the $0 trial offer; no old price |
| llms.txt | PASS | Names the plans, no figures |
| Other public pages and terms | PASS | They point to /pricing and give no figure for Nora |

## Promises against the code
| Promise | Result | Evidence |
|---|---|---|
| Any member, free or Premium | PASS | Referral Nova's check ignores tier. It needs a confirmed email and an account not removed |
| Same email on both sites | PASS | The worker uses the confirmed email on the Nora account |
| "checks your membership when you open the billing page" | PASS in code | `/jobs/member-price`, asked when plans are shown, and again at checkout |
| "Join first, then choose your plan" | PASS | A current subscriber who joins later is not moved to the member price, and the page doesn't say they would be |
| Nobody shown $29 is charged $49 | PASS | `memberShown` returns 409; tests cover it |
| Rate kept for the life of the subscription | PASS | No later re-check; the member portal lists only member prices. The page doesn't state this |
| Switch plan or interval | PASS in code | Depends on item 3 above |
| The member price works in production | **FAIL** | The blocker above |

## Rulebook items that apply
| Item | Result | Evidence |
|---|---|---|
| Title, H1, meta unchanged | PASS | Same as the live page today; 50 and 132 characters |
| Ranked page rule | PASS | Best query has 14 impressions in 28 days; one H2 added for the member block |
| Nora's numbers from code, no typed dollar figure | PASS | `team.test.ts` |
| Dashes, banned words, competitors | PASS | Gate |
| Date moved for a visible change | PASS | 2027-01-01 |
| URL unchanged, self canonical, index, prerendered | PASS | Built HTML |
| Link to Referral Nova | PASS | nofollow; the sign-up page answers 200 |
| `pnpm build`, `typecheck`, `test` (build and tests uncached) | PASS | Exit 0; gate 18 passed, 0 failed |
| `page_checks.py`, `validate-schema.py` | PASS | 0 findings; exit 0 |
| Rendered page | PASS | Monthly cards looked at, desktop and 500 wide. The yearly view and the whole join block were checked as text only |

## Optional
In the app, a member's card has a screen-reader "Was" before $49. That is today's public price, so "Public price" would be more exact (`billing-section.tsx`).

STATUS: NOT READY
