# CodeMate • Razorpay account, KYC and subscriptions

**Start here.** Asif D runs CodeMate personally without a registered business. This guide follows the Indian unregistered individual onboarding path. The dashboard may change the order of questions or request extra documents. Answer from your records if the facts differ.

**Keep private details out of GitHub.** Enter your full legal name, PAN, identity documents, bank details and verification codes only in the provider's secure onboarding screens. This repository contains public support details only. Never put passwords, OTPs, Aadhaar numbers or API secrets in this file, a GitHub issue or a screenshot.

## 1. Prepare before signing up

- Keep your own PAN and a phone you control ready. Check the spelling of your name against PAN and the bank account intended for settlements.
- Have the address where you operate, its PIN code and any requested proof available privately. The public address is blank by choice. If Razorpay requests an address during KYC, supply your actual address in its dashboard. Ask Razorpay which public disclosure is acceptable before submitting a site without a public business address.
- Keep the settlement account number, account holder name, IFSC and bank proof available. Use the documentation requested for your particular account.
- Review the customer policies below, including support availability and the proposed refund timeline. Resolve the address and any policy questions before enabling paid checkout.

## 2. Create your account

1. Open the [Razorpay Dashboard](https://dashboard.razorpay.com/). Choose Sign Up if you have no account, or sign in and continue activation if you already started.
2. Use an email or mobile number you control. Your supplied email is `asifd1253@gmail.com` and your 10-digit mobile number is `9182581253`. Keep dashboard access private even if the support contact is shared.
3. Create a unique password and complete the OTP checks on Razorpay. Enable two-factor authentication.
4. Choose India and the website payment option. Select **Unregistered** and **Individual** when asked about business type and subtype. Choose the equivalent individual option if the labels differ. Change this selection if you register a business later.

Follow [Razorpay's account setup instructions](https://razorpay.com/docs/payments/set-up/) for the current flow.

## 3. Fill the business fields

| Dashboard field | What to enter for CodeMate |
| --- | --- |
| Full name / owner / authorised person | Your full legal name exactly as verified on PAN. Use Asif D only if that matches the record. |
| Business or proprietor name | A proprietor is the person who owns the business. For individual legal identity, use the verified PAN name. For a brand or display name, use CodeMate. |
| Personal PAN | Enter your own PAN privately and verify the retrieved details. Correct discrepancies before continuing. |
| Brand name | CodeMate. Select Other if CodeMate is missing from the list. |
| Registration details and GST | Give your actual status. If you have a GSTIN, provide it and the requested proof. If you do not, choose the matching option when available. Never invent a registration number. |
| Category / subcategory | Choose the closest accurate category for a paid developer networking web service. If no category clearly covers a networking platform with user-generated profiles, messaging and calls, ask Razorpay support to classify it. |
| Platform and website | Website · [https://code-mate.in/](https://code-mate.in/). Use the root domain for the site, not the API URL. |
| Product | CodeMate Premium, a digital membership with skill-based developer discovery. |
| Collection method | Online recurring subscription in INR. No physical delivery. |
| Price and frequency | ₹99 monthly, up to 12 total payments including the first. The core account is free. |
| Average delivery time | Immediate online activation after confirmation of a paid cycle. Choose the closest same-day option if asked. |
| Average order value | ₹99 for one Premium charge. Enter actual figures if you have additional products. |
| Turnover / expected monthly volume | Use actual records or an honest forecast if asked for an estimate. For this plan, estimated monthly collections equal expected successful monthly charges multiplied by ₹99. |
| Social media | Provide only existing official CodeMate profiles. Skip optional links if none exist. |
| Support | Asif D · asifd1253@gmail.com · +91 9182581253 · 24 hours a day |
| Grievance contact | Asif D, same phone and email. This is the person customers can ask to review an unresolved complaint. |

**Suggested business description**

> CodeMate is a professional networking website for developers. Members create profiles, discover other developers and connect by mutual acceptance. Connected members can exchange messages and files and make voice and video calls. We sell a ₹99 monthly digital subscription that adds a skill filter to discovery. Access is delivered online when payment is confirmed.

## 4. Submit the website for review

In the dashboard, go to **Account & Settings → Website and app settings → Business website detail**. Choose Add or Edit, select Website, then enter the following links. Check each in a signed-out browser first. [Official website instructions](https://razorpay.com/docs/payments/dashboard/account-settings/business-website-details/)

| Field | Public URL |
| --- | --- |
| Website | https://code-mate.in/ |
| About us / service description | https://code-mate.in/about/ |
| Contact and grievances | https://code-mate.in/contact/ |
| Pricing | https://code-mate.in/pricing/ |
| Terms and conditions | https://code-mate.in/terms/ |
| Privacy policy | https://code-mate.in/privacy/ |
| Cancellation, returns and refunds | https://code-mate.in/refunds/ |
| Shipping and digital delivery | https://code-mate.in/shipping/ |
| Sign in | https://code-mate.in/login/ |
| Membership after login | https://code-mate.in/premium/ |

1. Answer **Yes** if asked whether payment requires login. The policy pages are public. Premium checkout requires a signed-in account with a completed profile photo.
2. If test credentials are requested, create a dedicated ordinary reviewer account at [Sign up](https://code-mate.in/signup/). Use a controlled email, unique password and an authorised profile image. Do not use your personal account or put real conversations in the reviewer account. Give credentials only to Razorpay through its secure review form. Revoke access after review.
3. For reviewer instructions, enter “Sign in, open Settings, select Premium and review the ₹99 monthly membership. Live payments are disabled pending activation.” If a working test checkout is requested, arrange test access on a separate staging environment.
4. If asked for a sample invoice, review [CodeMate's sample PDF](output/pdf/CodeMate-sample-invoice.pdf). It shows fictional customer data and an illustrative billing month. Check any legal name, address and tax fields requested by the dashboard before uploading. Supply a genuine invoice if the reviewer instead asks for actual transaction evidence.
5. Check the address requirement with support, review the entered URLs and submit the website. Monitor the dashboard for clarification requests. A working website does not guarantee approval.

## 5. Complete identity and bank verification

1. Follow the individual KYC screen. If offered CKYC, use the mobile linked to your record and verify the OTP. Check the retrieved identity and address.
2. If lookup fails, follow Razorpay's available DigiLocker, manual document or video KYC steps. Review the consent request before sharing any document. Use your own originals and complete video verification yourself if prompted.
3. Confirm the business category, actual operating address and delivery estimate when asked. The site address field and the address given privately during verification are separate.
4. Enter the correct settlement account holder name, account number and IFSC. Recheck the account number before verification. If automatic verification fails, use the proof options on screen, such as a cancelled cheque or bank confirmation.
5. Check all information, submit the application and respond to follow-up requests in the dashboard. Check the activation status and verify that Subscriptions is enabled before configuring Live keys. [Individual KYC and bank verification](https://razorpay.com/docs/payments/set-up/)

## 6. Website publication checklist

CodeMate offers a free developer network and a ₹99 monthly subscription for exact skill filtering. The initial implementation uses 12 payments at most, including the first payment. There is no trial or separate setup fee. Confirm this duration, tax treatment and the draft policies before accepting payments.

1. A push to `main` runs [Deploy CODEMATE to AWS EC2](.github/workflows/deploy.yml). The frontend build creates static HTML for public pages and direct entry points for sign-in and account screens. Express receives `/api/` requests with that prefix stripped by Nginx. Check [the public plan response](https://code-mate.in/api/billing/plan) and the links in step 4 after each release.
2. [Public contact defaults](backend/src/config/publicBusiness.json) are included in the build. Update them if they change. [The environment template](backend/.env.razorpay.example) lists the backend overrides. Keep the physical address empty until you have approved it for public display. The app currently requires that field before live checkout can be enabled.
3. Review the text in [PublicPage.jsx](frontend/src/pages/PublicPage.jsx) against your actual practices. The draft proposes five business days for refund review and two business days to initiate approved refunds. Confirm the refund rules, pricing, retention, privacy practices and timelines with your adviser. Set `POLICIES_APPROVED=true` after review and restart the server. This flag is local to CodeMate. It does not represent Razorpay approval. [Razorpay website guidance](https://razorpay.com/blog/payment-gateway-compliance/)
4. Verify the support inbox. The form saves requests in the MongoDB `supporttickets` collection and returns a reference. Assign a team member to monitor it and respond by email. The app does not forward emails or issue refunds automatically. Records expire after approximately 90 days. Test the public contact channels. Process approved refunds separately in Razorpay.

## 7. Configure subscriptions after onboarding

1. Use Test mode. Create a monthly plan with interval 1 and amount ₹99 in INR (9900 paise via API). Set `RAZORPAY_PLAN_ID` and the matching Test key ID and secret. CodeMate verifies the plan before opening checkout. Never put secrets in Vite variables or source control. [Integration guide](https://razorpay.com/docs/payments/subscriptions/integration-guide/)
2. Use a separate random webhook secret per environment. The production endpoint is `https://code-mate.in/api/billing/webhook`. For tests, use the corresponding HTTPS URL on staging. Express receives `/billing/webhook` after proxying. Enable subscription events including charged, activated, authenticated, pending, halted, paused, resumed, cancelled and completed. Set the matching `RAZORPAY_WEBHOOK_SECRET` on that server. Preserve the original JSON body and signature header. [Subscription events](https://razorpay.com/docs/webhooks/subscriptions/) and [validation](https://razorpay.com/docs/webhooks/validate-test/)
3. Set `RAZORPAY_MODE=test` and `RAZORPAY_ENABLED=true` on a staging instance. Restart the API. Complete a profile with a photo, open Settings → Premium and test authorisation, dismissal, retry, paid access, cancellation and duplicate webhooks. Compare subscription references and access dates with the provider dashboard. Confirm the skill filter disappears after expiry. Keep test and production databases separate.
4. When approved, use a Live plan, Live credentials, Live webhook and a distinct secret on the production server. Set `RAZORPAY_MODE=live` and enable checkout after checking the policy pages and contact information. Set `RAZORPAY_ENABLED=false` to stop new sales while retaining credentials for cancellations and status updates. Do not switch a production server with active subscriptions back to test mode.

## Billing operations

- Checkout creation requires login, a profile photo and explicit recurring payment consent. The server creates a subscription with a 24-hour authorisation window. [Create a subscription](https://razorpay.com/docs/api/payments/subscriptions/create-subscription/)
- A checkout callback is verified against the account’s stored subscription ID. Signed webhooks refresh current provider state. Only a confirmed paid cycle unlocks the filter. Check failed webhook deliveries and retry them in Razorpay. Refresh membership can reconcile a missed event.
- Stop renewal cancels the mandate immediately and preserves the last confirmed paid interval locally. Account deletion requires resolving outstanding billing first. Refunds and disputes require manual review, including any decision to revoke access. [Cancel a subscription](https://razorpay.com/docs/api/payments/subscriptions/cancel-subscription/)
- Run `node --test backend/test/billing.test.js` with `BILLING_TEST_PORT` set to the port of a disposable local MongoDB instance for integration coverage. The test uses simulated gateway calls and removes its randomly named database. Without the port, only the signature and entitlement unit test runs.
