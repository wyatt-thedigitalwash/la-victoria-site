# La Victoria Custom Gift Card System: Research and Build Plan

Prepared 2026-11-30. Planning only: no code has been written.

---

## 0. The short version

- **The idea works on paper.** Toast lets an outside system act as the gift card provider. Toast calls our API to check, redeem, sell, reload, and reverse cards. We own the balances and the guest experience.
- **The biggest unknown is Toast saying yes.** Toast documents only one path for this: its partner program, with an application, a signed partner agreement, and a certification call. Gift card integrations can't be turned on by the restaurant itself. Nothing in Toast's docs says a single restaurant can register its own provider. **Ask the client's Toast rep before any build work starts.**
- **Turning on a custom provider switches off Toast Gift Cards for the restaurant.** Toast's gift card reports also become hidden. Any outstanding Toast gift card balances must be exported and imported into our system.
- **Florida law is simple and favorable.** Cards can't expire and can't carry fees. Unredeemed balances belong to the restaurant and don't go to the state.
- **Payments: Stripe, with an approval step.** Stripe lists gift cards as a "restricted" business. The client's Stripe account needs Stripe's OK first.
- **Rough build effort:** about 14–19 developer days once approvals are in hand. Approvals and certification add calendar time (likely 3–8 weeks) that we don't control.

---

## 1. Toast gift card integration (research)

Sources are listed in section 11. "[DEV]" means Toast's developer docs, "[SUP]" means Toast's support site.

### 1.1 Access and approval

- Toast calls this an **"outbound API"**: Toast is the client and calls a server we build and host. [DEV apiUsingToastOutboundApis]
- Toast's integration types:
  - **Partner** integrations.
  - **Custom** integrations, for "Toast customers working with their own development teams," requested through the Toast account rep.
  - **Standard API access**: read-only, so it doesn't help here.
  - **Analytics API access**.
  - [DEV apiIntegrationTypes, apiCustomIntegrationOverview]
- The documented partner process [DEV integrationDevProcess]:
  1. Application and discovery.
  2. Review by Toast's compliance, privacy, security, and legal teams.
  3. **Signed partner agreement.**
  4. Sandbox credentials.
  5. **Certification call.**
  6. Alpha: one restaurant, about 1 week.
  7. Beta: 3–5 locations, several weeks.
  8. General availability.
- Toast says it "is not able to integrate with all interested integration partners."
- For developers building for one restaurant: "have your restaurant customer contact their Toast representative." [DEV integrationDevProcess]
- Gift card integrations aren't self-serve. They "will not be available via the My Integrations page." Toast must turn on internal settings. [DEV integrationDevProcess]
- What the restaurant needs [SUP Using-a-Gift-Card-Partner-Integration]:
  - The **Restaurant Management Essentials or Pro** suite, which includes Partner Integrations access.
  - The **Payments Setup** permission.
  - Toast Integrations Support to switch the provider on: "Restaurants cannot complete this step on their own."
- **Fees:** none published. Business terms sit in the partner agreement.

> **Could not confirm:** whether Toast will approve a provider built for one restaurant, under either a "custom" integration or a partner agreement. This is the gating question.

### 1.2 How Toast authenticates its calls to us

- Every request carries these headers: `Toast-Transaction-Type`, `Toast-Restaurant-External-ID` (the restaurant's GUID), `Toast-Transaction-GUID`, `Authorization`, `Content-Type: application/json`. [DEV apiGiftCardIntegrationExampleTransactionRequests]
- **Preferred: a static API key.** [DEV apiGiftCardIntegrationAuthentication, apiAuthenticatingRequestsFromToastApiClients]
  - We choose the key (up to 255 characters) and give it to Toast securely.
  - Toast sends it as `Authorization: <key>`, with no "Bearer" prefix.
  - Use separate sandbox and production keys.
  - Rotating a key has to be coordinated with Toast.
- **Older method: JWT.** It's deprecated, but the OpenAPI spec still describes it. We'd verify a JWT with Toast's public key from `/usermgmt/v1/oauth/token_key`.
- If authentication fails, return HTTP 400 with `ERROR_INVALID_TOKEN`. [DEV cookbook]
- Toast publishes its source IP addresses, but warns that allowlisting them "does not establish that a request came from the Toast platform." [DEV apiSourceIpAddresses]
  - Production: 3.12.119.197, 3.150.38.188, 18.219.209.103, 52.1.4.43, 52.4.163.102, 52.7.1.210, 52.203.68.97, 54.160.67.88, 100.56.82.39.
  - Sandbox: 34.233.248.143, 34.234.118.161, 34.235.205.28, 34.236.4.96.
- HTTPS is required. Toast calls one endpoint, and we choose its path. [DEV apiGiftCardIntegrationWorkflow]

> **Could not confirm:** which method a new integration gets today. Plan for the static key. Support JWT only if Toast asks for it.

### 1.3 Transaction types

All types are POSTs to one URL. The type is in the `Toast-Transaction-Type` header. [DEV apiGiftCardIntegrationWorkflow, OpenAPI giftcards]

| Type | Required? | What it does | Response must include |
|---|---|---|---|
| `GIFTCARD_GET_BALANCE` | **Required** | Check a card | `transactionStatus`, `getBalanceResponse.currentBalance` |
| `GIFTCARD_REVERSE` | **Required** | Undo an earlier transaction (voids, refunds, timeouts, tip changes) | `transactionStatus`, `reverseResponse.currentBalance` |
| `GIFTCARD_REDEEM` | Optional (needed in practice) | Pay with a card | `transactionStatus`, `redeemResponse.currentBalance`, `redeemResponse.redeemedValue` |
| `GIFTCARD_ACTIVATE` | Optional | Sell a new card at the POS | `transactionStatus`, `activateResponse.currentBalance` |
| `GIFTCARD_ADD_VALUE` | Optional | Reload a card at the POS | `transactionStatus`, `addValueResponse.currentBalance` |

- Toast **recommends supporting all of them**. Return `ERROR_TOAST_TRANSACTION_TYPE_NOT_SUPPORTED` for any type we skip. [DEV cookbook]
- Every request body can include `giftCardIdentifier`, `identifierSource` (KEYED, SCANNED, SWIPED, KEYED_ONLINE, UNKNOWN), and an optional `verificationCode` (the PIN).
- **REDEEM fields:** `redeemedValue`, `checkIdentifier`, `isCashOut`, `relatedTransaction`.
  - We may return a smaller `redeemedValue` than requested (a partial payment). The POS then shows a balance due.
  - `isCashOut: true` means pay out and zero the whole balance.
- **REVERSE rules:**
  - It carries `previousTransaction`, the original's `Toast-Transaction-GUID`.
  - Reversing a redeem adds the money back. Reversing an add-value removes it. Reversing an activation sets the card inactive with $0.
  - A balance check or a reverse can't itself be reversed.
- **There is no separate "refund" type.** Refunds and voids arrive as REVERSE.
- **Status codes:**
  - `ACCEPT`
  - `ERROR_CARD_INVALID`, `ERROR_CARD_NOT_ACTIVATED`, `ERROR_CARD_ALREADY_ACTIVATED`
  - `ERROR_INVALID_INPUT_PROPERTIES`, `ERROR_TRANSACTION_DOES_NOT_EXIST`, `ERROR_TRANSACTION_CANNOT_BE_REVERSED`
  - `ERROR_INVALID_TOKEN`, `ERROR_INVALID_RESTAURANT`
  - `ERROR_VERIFICATION_FAILED`, `ERROR_VERIFICATION_REQUIRED`, `ERROR_VERIFICATION_NOT_SUPPORTED`
  - `ERROR_TOAST_TRANSACTION_TYPE_NOT_SUPPORTED`, `ERROR_INVALID_TOAST_TRANSACTION_TYPE`
- **HTTP codes:** 200 with ACCEPT, 400 with any `ERROR_*`, 500 for our own unexpected failures. [DEV cookbook]
- **Toast sends several calls for one action:**
  - Selling a card sends GET_BALANCE (expecting `ERROR_CARD_NOT_ACTIVATED`), then ACTIVATE.
  - Reloading sends GET_BALANCE, then ADD_VALUE.
  - Toast says this order can change "without notice," so don't depend on it.
- **Tips:** adding a tip reverses the first redemption and sends a new one for the higher amount. The new one's `relatedTransaction` points to the original. [OpenAPI]
- **Add-value cap:** add-value is capped at $500 (changelog 2022-01-21). [DEV devPortalApiChangeLog]

### 1.4 Timeouts, retries, duplicates

- **Every response must come back in under 500 ms.** [OpenAPI]
- The loyalty docs (also linked from the gift card cookbook) say: 500 ms average, 5 s maximum, "after which point the Toast platform may close the socket and send another request." [DEV apiLoyaltyLatencyRequirements]
- **Duplicates:** "All gift card transactions must be considered idempotent." A repeat request with the same `Toast-Transaction-GUID` and the same card is the same request. Return the same answer and don't apply it twice. [OpenAPI, cookbook]
- **Timeouts:** if Toast gets no response, "the activation is considered failed." Toast may send a REVERSE for it. The guest is told to contact *our* support. [SUP Get-Help-With-Third-Party-Gift-Card-Transaction-Errors, cookbook]
- **What we must do:**
  - Store every GUID and the response we sent.
  - Replay stored responses for duplicates.
  - Handle a REVERSE that arrives for a transaction we never finished.

> **Could not confirm:** how many times Toast retries gift card calls, or whether a retry keeps the same GUID. Only the loyalty docs describe retries. Ask Toast during sandbox setup.

### 1.5 Testing and verification

1. Give Toast support a test endpoint so they can set up the sandbox. [DEV cookbook]
2. The sandbox is reliably available 9am–6pm ET and comes with a sandbox POS Android app. [DEV apiEnvironments]
3. Pass all **26 cases in Toast's gift card test plan**: missing and inactive cards, sell and reverse, balance, full and partial redeem, reverse redeem, tips, and add value with its reverse. [DEV integrationTestPlans]
4. Load-test with 10+ gift cards on one check. [DEV cookbook]
5. Walk through the test plan with Toast. After Toast confirms, send the production endpoint. [DEV cookbook]
6. The partner process also includes a 1-hour certification call, then alpha and beta phases. [DEV integrationDevProcess]

> **Could not confirm:** the "verification tool." The testing guide and the reference implementation pages returned "Access Denied," and Toast's example GitHub repo returned 404. Search snippets mention a sandbox-only verification tool and a Postman collection. Toast should give us access once the sandbox is set up.

### 1.6 What happens to Toast Gift Cards

- **One provider per restaurant group.** Enabling a partner "automatically disables Toast Gift Cards." [SUP Using-a-Gift-Card-Partner-Integration]
- **Reports disappear.** Toast Gift Card and Loyalty reports "are no longer accessible." Customer Care can switch them back on temporarily so they can be downloaded.
- **Existing Toast cards stop working** unless they're imported into the new provider's system.
- **Toast Online Ordering:** if the restaurant uses it, gift cards there may stop working. Toast lists only four providers for Online Ordering Pro: Valutec, Paytronix, eCard Systems, and Giftrocker. [SUP Set-Up-Third-Party-Gift-Cards-for-Online-Ordering-Pro]

### 1.7 Moving existing balances

- **Export:** in Toast Web, go to Reports > Payments > Gift Card Balances. Export all stores and all columns as CSV. Export the Inactive Gift Cards file too. [SUP Export-Toast-Gift-Cards-Data-for-Third-Party-Use]
- **Timing:** export **before** the switch. Migration "is not automatic."
- **Import:** each Toast card number becomes a card in our system with the same balance.

> **Could not confirm:** whether old Toast card numbers keep working at the POS once a third-party provider is on. Toast requires third-party numbers to **not** start with "862", which suggests "862" may be Toast's own prefix. If imported cards start with 862, the POS may not route them to us. **Ask Toast before migrating.**

### 1.8 Physical cards

- They're possible, but need a **card vendor** that sends Toast-compatible plastic cards and a CSV of the card numbers, which we import. [DEV cookbook; SUP Gift-Card-Encoding-Requirements-FAQ]
- **Number rules:**
  - Up to 21 digits for keyed entry. Longer numbers can only be swiped.
  - Must not start with "862".
  - Magnetic stripe Track 1/2 is supported.
  - Regular barcodes aren't supported.
  - QR codes must be Toast-generated, so **our emails can't use a QR code or barcode the POS can scan.** [DEV apiPhysicalGiftCardRequirements]
- Toast gives "no guarantee" that third-party cards will work.
- **Simple alternative:** printed paper cards showing a keyed number and PIN. No vendor is needed, and staff type the number.

### 1.9 Reporting

- Toast expects the provider to build cash-flow reports: sales, redemptions, outstanding balances, unclaimed balances, and cash-outs. [DEV cookbook]
- Once a provider is on, "all gift card reports are available on the partner side only." [SUP Using-a-Gift-Card-Partner-Integration]
- Cash-outs still show in Toast's Cash Activity Audit report. [SUP Cashing-Out-the-Remaining-Balance-of-a-Gift-Card]

### 1.10 Other facts that shape the design

- **PINs** are optional. We have to ask Toast to add PIN support to our setup.
  - `verificationCode` is `null` when PINs are off for the location.
  - It's `""` when PINs are on but the guest didn't enter one. [DEV workflow; Toast API announcement]
- **When Toast is in Offline Mode,** gift cards can't be used. If **our API is down,** cards can't be redeemed either. Toast documents no fallback. [SUP Offline-Mode-Loyalty-and-Gift-Cards]
- **Tips** go through REDEEM, and the POS won't allow a tip above the card's balance.

---

## 2. Legal and money handling (research)

> Not legal or tax advice. Anything marked **(confirm)** needs the client's lawyer or accountant.

### 2.1 Florida

- **Fla. Stat. 501.95:** a gift card bought in Florida **may not expire** and **may not carry any fee after the sale**. That includes dormancy, maintenance, service, and cash-out fees.
- **Exceptions where cards may expire:**
  - Charitable cards: at least 3 years.
  - Employee incentive cards: at least 1 year.
  - Promotional or loyalty cards the recipient didn't pay for.
  - Event-specific cards.
- **Cash refunds aren't required:** 501.95 doesn't require cashing out small balances. (confirm that no other Florida law does)
- **Penalty:** up to $100 per violation, under 501.142.
- **Unclaimed property:** Fla. Stat. 717.1045 says unredeemed gift cards **don't have to be reported** to the state. The money "is the property of the issuer."
  - Florida still requires a yearly holder report from businesses subject to Ch. 717, including "zero reports," due May 1. (confirm whether the restaurant already files)
- **Out-of-state buyers:** under *Texas v. New Jersey*, another state could claim unredeemed balances of buyers with addresses in that state. **Collect email only, not a postal address.** (confirm)

### 2.2 Federal

- **CARD Act / Regulation E (12 CFR 1005.20):** emailed store gift cards are covered.
  - Federal law allows expiration after 5+ years and some fees. Florida's stricter rule (no expiration, no fees) controls.
  - With no fees and no expiration, few disclosures are required. Any that are required must appear **during checkout** and **in the card email**.
  - Plan: show "No fees. Never expires." at checkout and in every card email.
- **FinCEN prepaid access:** a closed-loop card (one merchant) is exempt if a card can't hold or load more than **$2,000 in one day**.
  - Separately, selling more than **$10,000 to one person in one day** can make us a "seller of prepaid access" unless policies prevent it.
  - Fix: cap each card at $500, cap each buyer's daily total well under $10,000, and write the policy down.
- **Florida money transmitter law (Ch. 560):** a card redeemable only for the issuer's goods isn't a "payment instrument," so the restaurant isn't a money services business.

### 2.3 Taking payments safely: recommend Stripe

- **Recommendation: Stripe Embedded Checkout.**
  - The card form runs in Stripe's iframe on our page, so we never touch card numbers. That keeps us in the lightest PCI category (SAQ A).
  - The guest stays on lavictoriatampa.com, and the form takes our colors and logo.
  - It includes Apple Pay, Google Pay, and 3D Secure.
  - It has webhooks, a refunds API, and Radar fraud screening.
  - Fees: 2.9% + 30¢.
- **Why not the alternatives:**
  - Square adds a second merchant account and offers no advantage here.
  - Toast's hosted checkout is still prerelease and access is limited by Toast.
  - Toast's orders API can't sell gift cards.
- **Blocker:** Stripe lists gift cards as a **"restricted business"** that needs "additional due diligence." **The client's Stripe account must be cleared for this before we build.**
- **The Stripe account must be in the client's name,** because the money goes to their bank.
- **PCI note:** keep third-party scripts (analytics, chat, pixels) off the checkout page. The current SAQ A requires us to confirm the page isn't exposed to script attacks.

### 2.4 Refunds, chargebacks, fraud

- **Common fraud:**
  - Stolen credit cards used to buy gift cards that are emailed out and resold.
  - "Card testing" bots that try many small payments.
- **Controls (simple, effective):**
  - Card value $25–$500. Cap each buyer at $1,500 per day.
  - Cloudflare Turnstile on the purchase form (already on the site).
  - Stripe Radar is on by default.
  - **Hold for review:** authorize the payment, and capture it only if Radar marks it normal risk *and* it's under the review threshold. Hold everything else for staff review. An authorization stays valid about 7 days. Releasing a bad authorization never turns into a chargeback.
  - Deliver the card only after the payment is captured.
  - Require a PIN to redeem.
- **Chargebacks:**
  - When Stripe reports a dispute or early fraud warning, **freeze the card** at once. Toast then gets "invalid" on the next balance check.
  - If part of the card was already used, submit the redemption history as evidence.
  - If the dispute is lost, void the remaining balance.
  - Watch Visa's dispute monitoring. At low volume, even 5 disputes in a month can trigger it.
- **3D Secure:** it helps, but Visa doesn't give a liability shift on stored-value purchases. Treat it as friction, not protection. (confirm)
- **Refunds:**
  - Florida doesn't require refunds.
  - Suggested policy: "Non-refundable except as required by law. Unused cards may be refunded within 7 days at the restaurant's discretion."
  - A refund always voids the card first, and only the unused balance is refunded. Stripe keeps its fee. (confirm wording with lawyer)

### 2.5 Tax and accounting (all: confirm with accountant)

- **Sales tax:** the gift card sale isn't taxed. Tax is charged at redemption on the actual check, and Toast handles that.
- **Revenue:** sales are a liability (deferred revenue) until redeemed.
- **Unredeemed balances ("breakage"):** may eventually be recognized as revenue, since Florida doesn't claim it.
- **Records:** we store the sale date and every redemption, so the accountant can apply the federal 1-year deferral rule and track breakage.
- **Promotional bonus cards** ("buy $100, get $20") are allowed. The bonus must be a **separate promotional card**, clearly marked, and may expire. Never mix paid and bonus money on one card. (confirm)

---

## 3. Audit of the current project

### 3.1 What we can reuse

| Area | Current state | Reuse for gift cards |
|---|---|---|
| Stack | Next.js 16.2.2, React 19.2, Tailwind 4, TypeScript | Yes, as is |
| Hosting | Vercel | Yes: Toast endpoint, webhooks, cron |
| Supabase | `@supabase/supabase-js` 2.104, server-only `supabaseAdmin` with the service role key; used by `/api/applications` | Yes, for cards, ledger, orders, and admin login |
| Email | Resend 6.10; branded `emailShell`, `detailRow`, and `escapeHtml` in `src/lib/email-layout.ts`; sends from `noreply@lavictoriatampa.com` | Yes, for all gift card emails |
| Bot protection | Cloudflare Turnstile (`src/lib/turnstile.ts`, `src/components/Turnstile.tsx`) | Yes, on the purchase form and balance check |
| Form patterns | `/api/private-dining`: honeypot, field trimming, server validation, Turnstile last, clear errors | Yes, same pattern |
| Form UI | `FormControls.tsx` (`Cell`, `CONTROL`, `RULE`), `BrandButton.tsx`, `PageHero.tsx`, `BrandBorder.tsx` | Yes, for the purchase page |
| Auth helpers | `preview-auth.ts`: HMAC with Web Crypto plus constant-time compare | The compare helper fits the Toast API key check. The single shared password isn't good enough for a money admin. |
| Security headers | `next.config.ts` sets nosniff, frame DENY, referrer, permissions | Yes. Add a checkout-page Content-Security-Policy that allows Stripe. |
| Nav | `NAV_LINKS` in `src/lib/restaurant.ts` | Add "Gift Cards" |

### 3.2 What needs to change

- **`src/middleware.ts`:**
  - The new pages (`/gift-cards`, `/gift-cards/*`, `/admin/*`) must be allowed. Right now any path not on the list redirects to `/`.
  - `/api/*` is already public, so the Toast endpoint works.
  - Add login protection for `/admin`.
  - Next.js 16 renamed middleware to "proxy." `middleware.ts` still works but is deprecated, so move it over when we touch it.
- **Database migrations:** today the Supabase tables are created by hand. For a money system, keep the schema as SQL migration files in the repo, so it can be reviewed and rebuilt.
- **New packages:** `stripe`, `@stripe/stripe-js`, `@stripe/react-stripe-js`, and `@supabase/ssr` for admin login.
- **New environment variables:**
  - `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
  - `TOAST_GIFTCARD_API_KEY` (different values in sandbox and production)
  - `TOAST_RESTAURANT_GUIDS` (allowlist)
  - `GIFT_CARD_HASH_SECRET` (for hashing card numbers and PINs)
  - `CRON_SECRET` (scheduled email delivery)
- **Sitemap and robots:** add `/gift-cards`. Keep `/admin` out and mark it noindex.
- **Hosting plans (confirm):**
  - Vercel's Hobby plan doesn't allow commercial use and limits cron jobs, so the site needs Vercel Pro.
  - Supabase needs a paid plan with daily backups (point-in-time recovery is a good add-on). A money ledger can't live on a free plan.
- **Region:** put the Vercel functions in the same region as the Supabase database (likely US East), to meet Toast's 500 ms limit. Check the Supabase region.

### 3.3 Audit gaps

- These files were evicted to iCloud and couldn't be read: `package.json`, `src/lib/supabase.ts`, `src/app/api/leads/route.ts`, `src/app/api/locker-requests/route.ts`, `README.md`.
- Versions came from `package-lock.json`. Supabase usage came from `/api/applications`.
- Re-check those files after the project is fully downloaded.
- **Side note, outside this project:** `/api/applications` stores résumés with `getPublicUrl`. If the `resumes` bucket is public, anyone with the link can open an applicant's résumé. Worth switching to a private bucket with signed links.

---

## 4. The build plan

### 4.1 Guest experience: buying

**Page: `/gift-cards`**

1. **Choose an amount:** $50, $100, $150, $250, or a custom amount from $25 to $500 in whole dollars.
2. **Choose who it's for:**
   - "For me": the card is emailed to the buyer.
   - "As a gift": the buyer adds the recipient's name and email, a "from" name, and an optional message (up to 300 characters).
3. **Choose when to send:** now, or on a date up to 90 days ahead. Delivery is 9:00 AM Tampa time on that date.
4. **Buyer details:** name and email. A Turnstile check runs silently.
5. **Pay:** Stripe Embedded Checkout on the same page, with card, Apple Pay, or Google Pay. Before paying, the guest sees the terms: "No fees. Never expires. Not redeemable for cash except where required by law."
6. **Confirmation page (`/gift-cards/thank-you`):**
   - "Thank you. Your gift card is on its way" (or the scheduled date).
   - If the order is held for review: "We're confirming your order. You'll get an email shortly."

**What the guest receives**

- **Buyer receipt email:** amount, recipient, delivery date, order number, and the last 4 digits of the card. If it's for themselves, the full card email arrives too.
- **Gift card email (to the recipient):**
  - A branded card design, the amount, who it's from, and the message.
  - The **16-digit card number** in large type, plus a **4-digit PIN**.
  - How to use it, and a link to check the balance.
- **Delivery confirmation to the buyer:** sent when a scheduled gift goes out.
- No QR code or barcode, because the Toast POS can't scan third-party ones. Staff type the number.

**Page: `/gift-cards/balance`:** enter the number and PIN, pass Turnstile, see the balance. Rate-limited.

**Page: `/gift-cards/terms`:** the full terms and refund policy.

### 4.2 Redemption at the restaurant (through Toast)

1. The guest shows the email on their phone, or a printed card.
2. The server picks the gift card payment in Toast, then types the card number and PIN.
3. Toast calls us (GET_BALANCE, then REDEEM). We approve all or part of the amount.
4. If the balance is short, Toast shows the remaining amount due, and the guest pays the rest another way.
5. Tip added later: Toast reverses the first redemption and redeems the new total. We handle this automatically.
6. Check voided or refunded: Toast sends REVERSE, and the money goes back on the card.
7. **Selling cards in person (recommended):**
   - The restaurant keeps a small stack of printed, **not-yet-active** cards, generated in our admin.
   - Staff sell one in Toast like any gift card. Toast sends ACTIVATE with the amount, and the card goes live.
   - Reloading at the POS works the same way (ADD_VALUE).
   - This replaces the in-person sales that Toast Gift Cards handles today.

### 4.3 The Toast API endpoint

**URL:** `POST /api/toast/gift-cards` (we choose the path; Toast stores it).

**For every request:**

1. Check the `Authorization` header against `TOAST_GIFTCARD_API_KEY` with a constant-time compare. If wrong: `ERROR_INVALID_TOKEN`.
2. Check `Toast-Restaurant-External-ID` against the allowlist. If unknown: `ERROR_INVALID_RESTAURANT`.
3. Read `Toast-Transaction-Type` and `Toast-Transaction-GUID`. If missing or unknown: `ERROR_INVALID_TOAST_TRANSACTION_TYPE`.
4. Validate the body:
   - Convert dollar amounts to **whole cents**.
   - Reject negative amounts, or amounts with more than 2 decimals, with `ERROR_INVALID_INPUT_PROPERTIES`.
5. Make **one database call**: a Postgres function that does the whole transaction atomically (see 4.4) and returns the response.
6. Log the request: type, card last 4, status, and time taken. Never log the full number or the PIN.
7. Respond: 200 for ACCEPT, 400 for errors.
   - Unexpected failure: return 500 and alert us.
   - Target: under 300 ms total, keeping headroom under Toast's 500 ms limit.

**How each type is handled (inside the database function):**

| Type | Logic |
|---|---|
| Any | If this GUID and card were already processed, **return the stored response** without changing anything. |
| Any | If a PIN is enabled and missing: `ERROR_VERIFICATION_REQUIRED`. If wrong: `ERROR_VERIFICATION_FAILED`, and count the failure. After 5 failures, lock the card for 15 minutes. |
| GET_BALANCE | Unknown, voided, or frozen card: `ERROR_CARD_INVALID`. Inactive POS stock card: `ERROR_CARD_NOT_ACTIVATED`. Otherwise return the balance. |
| REDEEM | Lock the card row. `redeemed = min(requested, balance)`. If `isCashOut`, redeem the full balance (only if cash-out is enabled). Write a ledger entry, then return the new balance and the redeemed amount. |
| ACTIVATE | Card must exist and be inactive. Otherwise `ERROR_CARD_ALREADY_ACTIVATED` or `ERROR_CARD_INVALID`. Set the balance to `initialBalance` (max $500) and mark the card active. |
| ADD_VALUE | Card must be active. Enforce the $500 add-value cap and the $2,000 per-card daily limit. Add the value. |
| REVERSE | Find the original by `previousTransaction`. If it isn't found, record a "blocked" marker so a late-arriving original is rejected, then reply per Toast's guidance (confirm in sandbox). If it was already reversed, or is a balance check or a reverse: `ERROR_TRANSACTION_CANNOT_BE_REVERSED`. Otherwise write the opposite ledger entry. Reversing an activation sets the card to inactive with $0. |

**Why a Postgres function:** the lookup, the lock, the checks, and the ledger insert all happen in one round trip and one database transaction. That is the fastest way to hit 500 ms, and it makes double-spending impossible even when two terminals hit the same card at once.

### 4.4 Data model (Supabase Postgres)

All money is stored as **integer cents**. Row Level Security is on for every table, with no public access; only the server's service role can read or write.

**`gift_cards`**

- `id`
- `number_hash`: HMAC of the card number, unique. Used to look the card up.
- `number_last4`
- `pin_hash`
- `status`: `inactive` | `active` | `frozen` | `voided`
- `balance_cents`: kept in sync by the ledger; never edited directly.
- `source`: `online` | `pos` | `admin` | `migrated`
- `order_id`
- `created_at`, `activated_at`
- `failed_pin_attempts`, `locked_until`
- **Constraint:** `balance_cents >= 0`.

**`gift_card_ledger`**: append-only; nothing is ever updated or deleted.

- `id`, `card_id`
- `kind`: `issue` | `activate` | `add_value` | `redeem` | `reverse` | `cash_out` | `adjust` | `void` | `refund` | `migrate`
- `amount_cents`: signed (+ adds value, − removes it).
- `balance_after_cents`
- `toast_transaction_guid`, `toast_restaurant_guid`, `toast_check_id`
- `reverses_ledger_id`: **unique**, so a transaction can't be reversed twice.
- `actor`: `toast`, `stripe`, `system`, or an admin's email.
- `note`
- `response_json`: the exact response sent to Toast, replayed for duplicates.
- `created_at`
- **Unique index** on (`toast_transaction_guid`, `card_id`), so the same Toast request is never applied twice.

**`gift_card_orders`**: one per online purchase.

- `id`, `stripe_checkout_session_id` (unique), `stripe_payment_intent_id`
- `amount_cents`
- Buyer name and email; recipient name and email; from name; message
- `deliver_at`
- `status`: `pending` | `authorized` | `held` | `paid` | `delivered` | `refunded` | `disputed` | `canceled`
- `risk_level`
- `card_id`
- `created_at`, `delivered_at`

**`stripe_events`**: Stripe event IDs we've already processed, so webhook retries are ignored.

**`gift_card_email_log`**: what was sent, to whom, when, and the Resend message ID.

**`toast_request_log`**: type, last 4, status, duration in ms, and timestamp, for monitoring. Keep 90 days.

**`admin_users`**: email and role (`manager` | `staff`).

**Rules that keep money correct:**

- The balance changes **only** inside database functions that write a ledger row in the same transaction.
- A nightly check confirms that each card's balance equals the sum of its ledger. If not, alert us.
- Nothing is deleted. Corrections are new `adjust` entries with a reason and who made them.

### 4.5 Card number and security design

- **Number:** 16 digits. A fixed first digit that is not "8" (avoids Toast's "862" prefix), then 14 digits from a secure random generator, then a Luhn check digit that catches typos. Shown as `7XXX XXXX XXXX XXXX`.
- **Guessing:**
  - There are about 100 trillion possible numbers for a few hundred real cards.
  - Every check also needs the PIN.
  - Failed PINs lock the card.
  - The website balance check has Turnstile and a rate limit.
- **PIN:** 4 random digits, sent with the card, required at the POS. Needs Toast to turn on PIN support.
- **Storage:**
  - We store only an **HMAC** of the number and the PIN, keyed by a server secret, plus the last 4 digits.
  - A database leak alone doesn't reveal usable cards.
- **Lost email:** cards can't be "re-sent" because we don't store the number. Admin **reissues** instead: void the old card, move the balance to a new number, and email it. The old number then stops working, so a leaked email can't be reused.
- **Never logged:** full numbers and PINs don't go in logs, admin screens, or admin emails. Only the last 4 digits are shown.
- **Toast key:** a long random static key, stored only as a Vercel environment variable, compared in constant time.
- **Admin:** named accounts only. Every action is recorded in the ledger with the admin's email.

### 4.6 Online purchase: payment flow

1. **`POST /api/gift-cards/checkout`:**
   - Validate the form on the server: amounts, emails, message length, delivery date, Turnstile.
   - Check the buyer's daily total.
   - Create a pending order.
   - Create a Stripe Checkout Session (embedded mode, `capture_method: manual`, with the order ID in its metadata).
   - Return the client secret.
2. Stripe collects the payment in its iframe.
3. **`POST /api/stripe/webhook`:** verify the signature, skip events already seen, then:
   - `checkout.session.completed`: read Radar's risk level.
     - Normal risk and ≤ $300: **capture**, issue the card (ledger `issue`), and mark the order paid. Send the receipt. Send the card now, or queue it for the delivery date.
     - Otherwise: mark the order **held**, email the admin, and send the buyer a "confirming your order" email.
   - `charge.dispute.created` or `radar.early_fraud_warning.created`: **freeze** the card and alert the admin.
   - Dispute closed: won means unfreeze. Lost means void the remaining balance.
   - `charge.refunded` (for refunds made in the Stripe dashboard): void the card if it isn't voided already.
4. **Held orders:** the admin approves (capture, issue, send) or rejects (cancel the authorization, email the buyer). If nothing is decided within 5 days, alert again before the authorization expires.
5. **Scheduled delivery:** a Vercel Cron job runs every 15 minutes. It sends cards that are due and marks them delivered, and failed sends are retried. Cards are issued at purchase and only the email waits, so the money is already in the system.

### 4.7 Admin area (`/admin`)

**Login:** Supabase Auth email codes, limited to emails in `admin_users`. Two roles:

- **Staff:** look up cards, check balance and history, resend receipts.
- **Manager:** everything staff can do, plus issue, void, adjust, refund, approve held orders, see reports, and export data.

**Screens:**

1. **Card lookup:** search by last 4, full number, buyer or recipient email, or order number.
2. **Card detail:**
   - Status, balance, and the full ledger history (date, type, amount, balance after, Toast check, who).
   - Actions: **Reissue**, **Freeze or unfreeze**, **Void**, **Adjust balance** (reason required), and **Refund unused balance** (calls Stripe and voids the card).
3. **Orders:** a list with filters. The **Held for review** queue is pinned at the top, with Approve and Reject buttons.
4. **Issue a card:** a comp or manual card with an amount, recipient, and reason. It's sent like any gift card and shows up in reports as comp.
5. **POS card stock:** generate a batch of inactive cards. Download a print-ready sheet (number and PIN) for staff to hand out once activated at the POS.
6. **Reports:**
   - Sales by day, week, and month (online vs POS vs comp).
   - Redemptions.
   - **Outstanding balance (the liability)**.
   - Cash-outs and voids/refunds.
   - Cards with no activity in over 2 years (for the accountant's breakage estimate).
   - CSV export of the ledger for any date range, for the accountant.

Keep it plain: server-rendered pages, styled with the existing tokens, no charts at launch.

### 4.8 Emails (Resend, reusing `emailShell`)

| Email | To | When |
|---|---|---|
| Purchase receipt | Buyer | Payment captured |
| Your gift card | Recipient (or buyer) | Now or on the delivery date |
| Gift delivered | Buyer | When a scheduled card is sent |
| Order being confirmed | Buyer | Order held for review |
| Order canceled | Buyer | Admin rejects a held order |
| Card reissued | Card holder | Admin reissues |
| Admin: order held | Operations | Immediately |
| Admin: dispute or fraud warning | Operations + The Digital Wash | Immediately |
| Admin: system alert | The Digital Wash | Toast endpoint errors, slow responses, or a ledger mismatch |
| Admin: weekly summary | Operations | Monday morning: sales, redemptions, outstanding total |

- Send from `noreply@lavictoriatampa.com`, with reply-to set to `operations@lavictoriatampa.com`.
- Every card email includes "No fees. Never expires." and how to redeem.

### 4.9 Testing plan

**Automated tests (database functions and endpoint):**

- Every transaction type, both happy path and every error code.
- **Duplicates:** the same GUID sent twice gives the same response and one ledger row.
- **Race:** two REDEEMs on one card at the same moment never overdraw it.
- **Partial redeem:** asking for more than the balance returns the balance as redeemed.
- **Reverse:**
  - Reverse twice: the second is rejected.
  - Reverse a balance check: rejected.
  - Reverse an unknown GUID: blocked marker. A late original is then rejected.
  - Reverse a redeem on a card that was frozen afterwards.
- **Tip flow:** redeem, reverse, redeem a higher amount (with `relatedTransaction`).
- **Cash-out:** on, off, and when the balance is already zero.
- **Card states:** frozen, voided, and inactive cards each return the correct status.
- **Bad requests:** wrong key, unknown restaurant, missing headers, malformed body, amounts with 3 decimals, negative amounts.
- **PIN:** missing, wrong, lockout after 5, `null` vs `""`.
- **Speed:** 200 requests in a row; check the 95th-percentile time is under 300 ms from Vercel to Supabase.

**Stripe tests (test mode):**

- Normal purchase, high-risk test card (held), declined card, 3D Secure card.
- Webhook replayed twice: only one card is issued.
- Dispute test card: the card is frozen.
- Refund from the dashboard: the card is voided.

**Email tests:** every template in Gmail, Outlook, and Apple Mail, in dark mode, and on mobile.

**Toast sandbox:**

- All 26 cases in Toast's test plan.
- 10+ cards on one check.
- Toast's verification tool, if they give us access.
- Walk through the test plan with Toast.

**Staff dry run:** real staff sell a POS card, redeem an online card, split a check, add a tip, and void a check, all in the sandbox POS.

### 4.10 Launch checklist

**Before building (client and Toast):**

- [ ] **Client** asks their Toast rep: will Toast enable a custom gift card provider built for La Victoria? On what terms, at what cost, and on what timeline?
- [ ] **Client** confirms they have, or will buy, Restaurant Management Essentials or Pro.
- [ ] **Client** tells us whether they currently sell Toast gift cards, and the total outstanding balance.
- [ ] **Client** uses Toast Online Ordering? If yes, accept that gift cards won't work there.
- [ ] **Client** opens or uses their own Stripe account, and Stripe confirms gift card sales are OK.
- [ ] **Client's lawyer** reviews the terms and refund policy. **Accountant** confirms the accounting approach.
- [ ] **We** confirm Vercel Pro and a paid Supabase plan with backups.

**Before go-live:**

- [ ] **Toast:** sandbox set up, test endpoint registered, PIN support added, sandbox static key exchanged.
- [ ] **We:** pass all 26 Toast test cases, then review them with Toast (and do the certification call, if required).
- [ ] **We:** set production keys in Vercel (Stripe live, Toast production key, hash secret, cron secret).
- [ ] **Client:** Toast Web user with Payments Setup permission. Confirm the cash-out setting (recommended: off) and the PIN setting (on).
- [ ] **Client:** download all Toast Gift Card reports, and export the Gift Card Balances and Inactive Gift Cards CSVs. **Do this before the switch.**
- [ ] **We:** import those balances (only after Toast confirms the old card numbers will route to us).
- [ ] **Toast Integrations Support:** register the production endpoint and switch the provider on. *This disables Toast Gift Cards.*
- [ ] **We:** a live $1 test card, bought, redeemed at the real POS, and refunded.
- [ ] **Client:** add admin users, train staff (redeeming, selling POS cards, what to do if a card is declined), and print the POS card stock.
- [ ] **We:** add the "Gift Cards" nav link, sitemap entry, and page metadata, and announce.

### 4.11 Ongoing maintenance and monitoring

- **Uptime:**
  - An external monitor checks a health route every minute; it alerts by text or email if the site is down.
  - When our API is down, guests **can't pay with gift cards**. This is the most important thing to watch.
- **Error and speed alerts:** from `toast_request_log`:
  - Any 500 error.
  - 3+ responses over 400 ms in an hour.
  - Unexpected spikes in declined PINs.
- **Nightly checks:**
  - Ledger sums equal card balances.
  - Every paid Stripe order has exactly one card.
  - Held orders older than 5 days.
  - Any mismatch emails us.
- **Backups:** confirm daily Supabase backups. Test a restore once a quarter.
- **Key rotation:** the Toast API key and hash secret are documented. Coordinate Toast key changes with Toast.
- **Monthly:** check Stripe disputes against Visa's thresholds. Send the reports export to the accountant.
- **Yearly:** check whether Florida still requires a zero unclaimed-property report (by May 1). Review the terms.
- **Updates:** keep Next.js, Stripe, and Supabase packages patched. Re-run the automated tests after each update.
- **Support:** a written runbook for staff, covering card declined, guest lost their email, wrong amount, and API down.

---

## 5. Build phases and effort

Rough estimates for one developer. Approval waits are calendar time, not effort.

| # | Phase | Main work | Effort |
|---|---|---|---|
| 0 | **Approvals and decisions** | Toast answer, Stripe approval, client decisions, lawyer and accountant review, hosting plans. *Gate: don't start Phase 2 until Toast says yes.* | 3–5 hrs of ours; 2–6 weeks calendar |
| 1 | **Data model and ledger** | Migrations, tables, row security, Postgres functions for every money movement, card number and PIN generation, automated tests | 2–3 days |
| 2 | **Toast endpoint** | Route, auth, restaurant check, validation, logging, latency tuning; sandbox setup; run the 26 cases | 2–3 days + Toast scheduling |
| 3 | **Online purchase** | `/gift-cards` page and form, Embedded Checkout, checkout API, webhook, manual capture and risk hold, confirmation page, terms page, middleware and nav updates | 3 days |
| 4 | **Emails and delivery** | 10 templates on `emailShell`, scheduled delivery cron, email log | 1.5 days |
| 5 | **Admin area** | Supabase Auth login, roles, lookup, card detail and actions, orders and review queue, issue card, POS stock batch, reports, CSV export | 3.5–4 days |
| 6 | **Balance check page** | `/gift-cards/balance` with Turnstile and rate limit | 0.5 day |
| 7 | **Monitoring** | Health route, alerts, nightly checks, runbook | 1 day |
| 8 | **Certification and launch** | Toast walkthrough or certification, Stripe live mode, balance migration, staff dry run, live test, go-live | 1–2 days + Toast scheduling |
| | **Total** | | **about 14–19 developer days** |

Phase 1 comes first because everything else writes to the ledger. Phase 2 comes next because it carries the most risk and Toast's review is the slowest step: if Toast rejects it, we lose the least work.

---

## 6. Risks (ranked by severity)

1. **Toast may not approve a self-built provider (blocker).** The only documented path is the partner program, with a contract and certification, and Toast turns some partners away. *Mitigation:* get a written answer from Toast before any build work. Have a fallback ready (Decision 2).
2. **Our API becomes a point of failure at the register.** If Vercel or Supabase is down, or we respond slower than 500 ms, gift cards are declined at the table. *Mitigation:* a single-call database design, matching regions, uptime alerts, a staff runbook, and paid hosting plans.
3. **Turning it on disables Toast Gift Cards.** Existing cards, Toast reports, and gift cards in Toast Online Ordering stop working. Imported Toast-numbered cards may not route to us (the "862" question). *Mitigation:* export everything first, confirm the routing with Toast, and keep a small manual-honor process for edge cases.
4. **Stripe may refuse or limit gift card sales** (a "restricted business"). *Mitigation:* ask Stripe up front, in the client's account. Fallback: Square.
5. **Fraud and chargebacks.** Gift cards are a top target for stolen credit cards. A handful of disputes can trigger Visa monitoring. *Mitigation:* caps, risk hold with manual capture, Turnstile, a PIN, freezing on dispute.
6. **Ongoing responsibility.** The Digital Wash becomes the operator of a financial system that holds the restaurant's customer money, around the clock. *Mitigation:* a maintenance agreement, monitoring, a runbook, and clear ownership of the client's Stripe, Supabase, and Vercel accounts.
7. **Cost of the Restaurant Management suite and any Toast partner fees.** These aren't published and could make the project not worth it. *Mitigation:* get the numbers in Phase 0.
8. **Legal or accounting missteps** (terms, refunds, out-of-state buyers, bonus cards). *Mitigation:* lawyer and accountant review before launch. No promo cards at launch.
9. **Local setup risk (now).** This project lives in iCloud Drive and has evicted files, including `.git` data. *Mitigation:* move the repo out of iCloud before development starts (already decided).

---

## 7. Decisions needed

Recommended options are marked **(Recommended)**.

**1. How do we approach Toast?**
- A. The client asks their Toast rep now, before any build work, and we join the call to ask the technical questions. **(Recommended)**
- B. We build first, then ask Toast.
- C. The Digital Wash applies to Toast's partner program directly.

**2. If Toast says no, or the cost is too high, what's the fallback?**
- A. Use Toast's own gift cards and link to Toast's online gift card page from the site. No build needed. **(Recommended)**
- B. Use an approved provider that works with Toast (e.g. Giftrocker, eCard Systems). Partly branded, monthly fee.
- C. Drop online gift cards for now.

**3. Which payment setup?**
- A. Stripe Embedded Checkout, in the client's own Stripe account. **(Recommended)**
- B. Stripe's hosted checkout page (leaves our site, slightly simpler).
- C. Square Web Payments.

**4. Should staff be able to sell gift cards in person at the POS?**
- A. Yes, with printed cards generated in our admin and activated at the POS. **(Recommended)**
- B. No, online sales only. Note that once Toast Gift Cards is off, the restaurant would have no in-person gift card sales.
- C. Yes, with plastic cards from a Toast-compatible card vendor (costs more and takes longer).

**5. Does the client currently sell Toast gift cards with balances still out?**
- A. Yes: export and import them, after Toast confirms the old numbers will route to us. **(Recommended if yes)**
- B. Yes, but few: honor them manually and issue new cards on request.
- C. No: nothing to migrate.

**6. Require a PIN to redeem?**
- A. Yes, a 4-digit PIN. **(Recommended)**
- B. No, card number only.

**7. Which amounts can guests buy?**
- A. $50 / $100 / $150 / $250, plus a custom amount from $25 to $500. **(Recommended)**
- B. Preset amounts only.
- C. Custom amount only.

**8. Per-buyer daily limit?**
- A. $1,500 per buyer per day. **(Recommended)**
- B. $2,500.
- C. $5,000.

**9. Delivery timing?**
- A. Now, or on a date up to 90 days ahead, at 9 AM Tampa time. **(Recommended)**
- B. Now only.
- C. Any date and time up to a year ahead.

**10. When should orders be held for manual review?**
- A. Hold when Stripe flags risk or the order is over $300. **(Recommended)**
- B. Hold every gift sent to someone other than the buyer.
- C. Never hold. Rely on Stripe alone.

**11. Refund policy?**
- A. Non-refundable except as required by law. Unused cards refundable within 7 days at the restaurant's discretion. **(Recommended, lawyer to confirm)**
- B. Strictly non-refundable.
- C. Unused cards refundable anytime.

**12. Allow cash-out of small leftover balances at the POS?**
- A. No (not required in Florida). **(Recommended)**
- B. Yes, under $5.
- C. Yes, under $10.

**13. Promotional bonus cards (e.g. "buy $100, get $20") at launch?**
- A. No, add later as a separate promo card type. **(Recommended)**
- B. Yes, for the holiday season.

**14. How do admins log in?**
- A. Named accounts with email login codes, with staff and manager roles. **(Recommended)**
- B. One shared password, like the preview site.

**15. Include a balance-check page on the website?**
- A. Yes, with number + PIN and bot protection. **(Recommended)**
- B. No, guests check at the restaurant.

**16. Which admin emails?**
- A. Immediate alerts for held orders, disputes, and errors, plus a weekly summary. **(Recommended)**
- B. An email for every sale.
- C. No emails; check the admin.

**17. Hosting plans?**
- A. Confirm Vercel Pro and a paid Supabase plan with daily backups before launch, in accounts the client can access. **(Recommended)**
- B. Stay on the current plans.

**18. Ongoing support?**
- A. A monthly maintenance retainer covering monitoring, alerts, updates, and staff support. **(Recommended)**
- B. Hourly, as needed.

---

## 8. Questions to ask Toast (bring to the first call)

1. Will you enable a custom gift card provider built for one restaurant (La Victoria)? Through which program, on what agreement, at what fees, and on what timeline?
2. Which Restaurant Management tier is required, and what does it cost?
3. Static API key or JWT for new integrations?
4. Retry behavior: how many retries, and is the GUID the same? Is a timed-out request always followed by a REVERSE? What should we return for a REVERSE of a transaction we never saw?
5. Will existing Toast gift card numbers (if any start with "862") route to a third-party provider after the switch?
6. Can we get access to the sandbox verification tool and the testing guide?
7. Can PIN support be added to our setup?
8. Does the restaurant use Toast Online Ordering, and what happens to gift cards there?
9. Is a certification call and alpha/beta phase required for a single-restaurant integration?

---

## 9. What I could not confirm

- Whether Toast approves single-restaurant providers, and any fees.
- Gift-card-specific retry behavior, and the exact maximum timeout (only the 500 ms target is confirmed).
- Which auth method new integrations get (the docs conflict).
- The testing guide, the verification tool, and the reference implementation (access denied).
- Whether imported Toast card numbers will route to us.
- Whether a self-built provider could ever work with Toast Online Ordering.
- Stripe's approval for this business, and any limits.
- Whether 3D Secure gives any liability shift for gift card purchases.
- Florida's current unclaimed-property filing instructions (the state portal blocked automated access).
- Five project files that iCloud had evicted (section 3.3).

---

## 10. Out of scope (on purpose)

- Apple Wallet or Google Wallet passes.
- Plastic cards (unless Decision 4C).
- Loyalty points.
- Multi-location support.
- Promo cards at launch.
- Charts and dashboards.
- Buying several cards in one checkout. One card per checkout keeps the flow and the refunds simple; add a cart later if needed.

---

## 11. Sources

**Toast developer docs**
- Outbound APIs: https://doc.toasttab.com/doc/devguide/apiUsingToastOutboundApis.html
- Integration types: https://doc.toasttab.com/doc/devguide/apiIntegrationTypes.html
- Custom integrations: https://doc.toasttab.com/doc/devguide/apiCustomIntegrationOverview.html
- API access FAQs: https://doc.toasttab.com/doc/devguide/devApiAccessFAQs.html
- Integration development process: https://doc.toasttab.com/doc/devguide/integrationDevProcess.html
- Gift card overview: https://doc.toasttab.com/doc/devguide/apiGiftCardIntegrationOverview.html
- Gift card workflow: https://doc.toasttab.com/doc/devguide/apiGiftCardIntegrationWorkflow.html
- Gift card authentication: https://doc.toasttab.com/doc/devguide/apiGiftCardIntegrationAuthentication.html
- Authenticating requests from Toast: https://doc.toasttab.com/doc/devguide/apiAuthenticatingRequestsFromToastApiClients.html
- Example requests: https://doc.toasttab.com/doc/devguide/apiGiftCardIntegrationExampleTransactionRequests.html
- Gift card API reference (OpenAPI): https://doc.toasttab.com/openapi/giftcards/overview/
- Cookbook, building a gift card integration: https://doc.toasttab.com/doc/cookbook/apiHowToGiftCard.html
- Test plans: https://doc.toasttab.com/doc/devguide/integrationTestPlans.html
- Environments and sandbox: https://doc.toasttab.com/doc/devguide/apiEnvironments.html
- Source IP addresses: https://doc.toasttab.com/doc/devguide/apiSourceIpAddresses.html
- Physical card requirements: https://doc.toasttab.com/doc/devguide/apiPhysicalGiftCardRequirements.html
- Loyalty latency (referenced by the gift card cookbook): https://doc.toasttab.com/doc/devguide/apiLoyaltyLatencyRequirements.html
- Handling downtimes: https://doc.toasttab.com/doc/devguide/apiHandlingDowntimes.html
- API changelog: https://doc.toasttab.com/doc/relnotes/devPortalApiChangeLog.html
- Testing guide (access denied): https://doc.toasttab.com/doc/devguide/apiGiftCardIntegrationTestingYourImplementation.html

**Toast support**
- Using a gift card partner integration: https://support.toasttab.com/article/Using-a-Gift-Card-Partner-Integration
- Export Toast gift card data: https://support.toasttab.com/en/article/Export-Toast-Gift-Cards-Data-for-Third-Party-Use
- Third-party gift card transaction errors: https://support.toasttab.com/en/article/Get-Help-With-Third-Party-Gift-Card-Transaction-Errors
- Gift card encoding FAQ: https://support.toasttab.com/article/Gift-Card-Encoding-Requirements-FAQ-1492810278469
- Online Ordering Pro third-party gift cards: https://support.toasttab.com/en/article/Set-Up-Third-Party-Gift-Cards-for-Online-Ordering-Pro
- Offline mode: https://support.toasttab.com/en/article/Offline-Mode-Loyalty-and-Gift-Cards
- Cash-out: https://support.toasttab.com/en/article/Cashing-Out-the-Remaining-Balance-of-a-Gift-Card

**Law and regulation**
- Fla. Stat. 501.95: http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0500-0599/0501/Sections/0501.95.html
- Fla. Stat. 501.142: http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0500-0599/0501/Sections/0501.142.html
- Fla. Stat. 717.1045: http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0700-0799/0717/Sections/0717.1045.html
- Fla. Stat. 717.102: http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0700-0799/0717/Sections/0717.102.html
- Fla. Admin. Code 69G-20.034: https://www.law.cornell.edu/regulations/florida/Fla-Admin-Code-Ann-R-69G-20-034
- NAUPA Florida summary: https://unclaimed.org/reporting/florida/
- Fla. Stat. 560.103: http://www.leg.state.fl.us/statutes/index.cfm?App_mode=Display_Statute&URL=0500-0599/0560/Sections/0560.103.html
- Fla. Admin. Code 12A-1.089 (gift certificate sales tax): https://www.law.cornell.edu/regulations/florida/Fla-Admin-Code-Ann-R-12A-1-089
- 12 CFR 1005.20: https://www.ecfr.gov/current/title-12/chapter-X/part-1005/subpart-A/section-1005.20
- CFPB official interpretations: https://www.consumerfinance.gov/rules-policy/regulations/1005/interp-20/
- 31 CFR 1010.100 (prepaid access): https://www.ecfr.gov/current/title-31/subtitle-B/chapter-X/part-1010/subpart-A/section-1010.100
- Texas v. New Jersey: https://supreme.justia.com/cases/federal/us/379/674/
- 26 CFR 1.451-8: https://www.ecfr.gov/current/title-26/chapter-I/subchapter-A/part-1/section-1.451-8

**Payments**
- Stripe restricted businesses: https://stripe.com/legal/restricted-businesses
- Stripe PCI guide: https://stripe.com/guides/pci-compliance
- Stripe pricing: https://stripe.com/pricing
- Stripe Radar pricing: https://stripe.com/radar/pricing
- Stripe card testing: https://docs.stripe.com/disputes/prevention/card-testing
- Stripe authorization holds: https://docs.stripe.com/payments/place-a-hold-on-a-payment-method
- Stripe 3D Secure: https://docs.stripe.com/payments/3d-secure/authentication-flow
- Stripe dispute monitoring programs: https://docs.stripe.com/disputes/monitoring-programs
- PCI SAQ A update: https://blog.pcisecuritystandards.org/important-updates-announced-for-merchants-validating-to-self-assessment-questionnaire-a
- Square Web Payments: https://developer.squareup.com/docs/web-payments/overview
- Toast orders API (no gift cards): https://doc.toasttab.com/doc/devguide/portalOrdersApiOverview.html
