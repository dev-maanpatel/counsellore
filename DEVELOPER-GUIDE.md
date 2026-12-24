# Counsellore website: developer handoff

> **The complete, printable guide is DEVELOPER-GUIDE.docx** (Word, 54 pages: setup, database, API, sign-in, WhatsApp, Razorpay, invoices and GST, security, hosting, testing, launch day and after launch). This file is the short summary, and it is the one that matches the React code. The Word guide was written for the earlier plain HTML version: its advice on the server still applies, but its file names do not (see the table in section 2).

This folder is the new counsellore.com: every page, the client and professional areas, and an admin portal, built with React, TypeScript and Vite. The front end is finished. What it needs to go live is a server behind it: a database, real sign-in, WhatsApp messages, Razorpay payments, email and file storage. This guide says exactly where each one plugs in.

## 1. What is in this folder

| Folder or file | What it is |
|---|---|
| `src/` | The app. The README lists its folders. |
| `public/assets/` | Logos and guide covers. |
| `scripts/prerender.mjs` | Last step of the build: writes one HTML file per page. |
| `dist/` | The built site (created by `npm run build`, not in git). This is what gets hosted. |
| `website/`, `tools/` | The earlier plain HTML site and its scripts, kept for comparison. Not used by the app. |
| `docs-site-notes.md` | Notes on the earlier version: features and stored records. The current record shapes are the types in `src/types/index.ts`. |
| `DEVELOPER-GUIDE.docx` | The long guide, in Word. |

**Preview it locally:** `npm install`, then `npm run dev`, then open http://localhost:5173. Everything works with test data saved in the browser.

## 2. How it works today

- Every address is listed in `src/app/routes.tsx`. Each page is loaded when first visited. Titles and search descriptions are in `src/config/pages.ts`.
- Public pages are also written out as HTML at build time, so search engines and slow connections get the full text.
- **All data goes through `src/services`.** Today those functions use `src/lib/storage.ts`, which saves to the browser's `localStorage` (keys starting `counsellore2:`). Pages and components never touch storage themselves. Going live means replacing the inside of these functions with calls to your API.
- Components read data with the `useStored` hook (`src/hooks/useStore.ts`), which updates them when something changes. It reads immediately, so with an API either load the data in the route first or move to a data-fetching library.
- Search the code for `INTEGRATION POINT` to find each place that stands in for a server.

Where things moved from the earlier version:

| Earlier | Now |
|---|---|
| `CL.store` | `src/lib/storage.ts`, used only by `src/services` |
| `CL.session`, `CL.bookings`, `CL.settings()` | `session.ts`, `bookings.ts`, `settings.ts` in `src/services` |
| `CL.otp`, `CL.pay()`, `CL.pw` | `src/services/otp.ts`, `src/services/payments.ts`, `src/lib/password.ts` |
| `CL.slotsFor()`, `CL.wa()` | `slotsFor` in `src/services/experts.ts`, `whatsappLink` in `src/services/settings.ts` |
| `assets/data.js`, `assets/specs.js` | `src/data/` |
| `assets/booking.js` | `src/components/booking/` |
| `assets/admin/*.js` | `src/pages/admin/` |
| `articles/*.html`, legal pages | `src/content/` (Markdown) |

## 3. Go-live checklist

1. **Hosting:** run `npm run build` and host `dist/` on HTTPS at counsellore.com (on Vercel, `vercel.json` does all of this). Set `404.html` as the not-found page, serve `/experts` from `experts.html`, and send unknown addresses under `/account/`, `/pro-dashboard/` and `/admin/` to `account.html`, `pro-dashboard.html` and `admin.html`.
2. **Backend and database:** build the API and tables for the records in `src/types/index.ts`. Replace the functions in `src/services` with API calls (section 4).
3. **Sign-in:** real accounts and server sessions for clients, professionals and admins (section 5).
4. **Admin security:** server-checked password plus email code, a role check on every admin API call, and the portal behind the session (section 6).
5. **WhatsApp:** one-time codes and the booking notifications (section 7).
6. **Razorpay:** payments, signature check, webhook and refunds (section 8).
7. **Email:** admin codes and account emails (section 9).
8. **Invoices:** numbering and GST split done on the server (section 10).
9. **Files:** private storage for application documents and professional photos (section 11).
10. **Remove the demo-only parts** listed in section 12.
11. **Fill in the remaining placeholders** (section 13).
12. **Redirect the old PHP addresses** to the new pages (section 14).
13. **Test** with the checklist in section 16.

## 4. Replacing the data layer

The shape of every record is in `src/types/index.ts`. Suggested tables and who may use them:

| Records | Table | Read | Write |
|---|---|---|---|
| `bookings` | bookings | the client (own), the professional (own), admin | booking flow (after payment), client (cancel or move own), professional (mark completed), admin |
| `accounts`, `profile:<email>`, `prefs:<email>` | users, user_prefs | the user, admin | sign-up, account page, admin |
| `applications` | professional_applications | admin | Join form (public) |
| `listed`, `proStatus`, `proStatusNote` | professionals | public (listing fields only), admin | admin (approve, suspend) |
| `schedule:<expertId>` | schedules | public (open times only), the professional | the professional |
| `proProfile:<expertId>` | professional_profiles | public, the professional | the professional |
| `posts`, `postEdits` | posts | public (published only), admin | admin |
| `serviceEdits` | services | public, admin | admin |
| `messages` | contact_messages | admin | Contact form (public) |
| `notify` | waitlist | admin | booking window (public) |
| `subscribers` | newsletter_subscribers | admin | Insights page (public) |
| `userFlags` | user_blocks | admin | admin |
| `settings` | settings | public (fee, contacts, invoice details), admin | admin |
| `audit` | admin_audit_log | admin | server, on every admin action |
| `taken` | (derive from bookings) | public: expert, date, time only | server |

Notes:

- **Availability:** `slotsFor()` in `src/services/experts.ts` gives the open times for an expert on a date. It uses the professional's saved schedule (`schedule:<id>`, including days off and the "repeat every week" option), minus booked slots. Professionals who never saved a schedule get a generated pattern (`firstFree` and a hash). That is demo data: on the live site, show only real schedules.
- **Double booking:** the browser checks the slot before payment, but two people can still pay for the same slot at once. Lock the slot on the server when creating the Razorpay order, and confirm it when payment succeeds.
- **The expert list** (`BASE_EXPERTS` in `src/data/experts.ts`) holds the current team, taken from the live team page. Approved applications are added to it. On the live site, this list comes from the professionals table.
- **Insights:** the 18 guides are Markdown files in `src/content/articles/`, with their titles and dates in `src/data/insights.ts`. Posts written in the admin portal are shown at `/articles/post?id=…`. Both are rendered safely by `src/components/content/Markdown.tsx`.

## 5. Accounts and sign-in

**Clients** (`src/pages/auth/`, `src/pages/account/`):

- **Create account:** name, email, WhatsApp number and password, then a WhatsApp code. The account works only once the number is verified.
- **Booking without an account:** after the details step, the client enters a WhatsApp code and sets a password on the same step. This creates a verified account and signs them in.
- **Email that already has an account, not signed in:** they can book with no code. The booking is added to that account, but nobody is signed in and the account's details are not changed.
- **Forgot password:** a WhatsApp code to the account's number, then a new password.
- **Changing the phone number** on the account page needs a code sent to the new number.
- **Blocked clients** (admin) cannot sign in or book.

**Professionals** (`/login?pro=1`, `src/pages/pro/`): there is no "create account" here; professionals apply on `/for-professionals` and an admin approves them.

- The sign-in page has a **"Your Counsellore profile" picker. It is a demo stand-in: remove it**, and link each professional's login to their expert record on the server.
- Suspended professionals cannot sign in.

**Passwords:** today they are hashed in the browser (`src/lib/password.ts`, PBKDF2) only because there is no server. On the live site:

- send passwords over HTTPS
- hash them on the server with bcrypt or Argon2
- keep sessions in secure, httpOnly, SameSite cookies
- protect forms against CSRF
- limit sign-in and code attempts

## 6. Admin portal

- **Sign-in** (`/admin/login`): email and password, then a 6-digit code sent to that email. A session must pass both steps (`mfa` on the session). Today any password of 8 or more characters works for an email on the admin list, and the code is shown on screen: both must be checked by the server.
- **The admin list** is managed in Settings → Admin team.
- **Security:**
  - Every admin API call must check the server session and role; hiding the page is not enough.
  - Consider restricting `/admin/` by IP or basic auth as an extra layer.
  - The admin pages already carry a `noindex` tag.
- **The activity log** (`audit`) should be written by the server on each admin action, not by the browser.

## 7. WhatsApp

| What | Where in the code | Notes |
|---|---|---|
| One-time codes: sign-up, booking, sign-in of unverified accounts, forgot password, phone change | `sendOtp()` and `verifyOtp()` in `src/services/otp.ts` | The server generates the code, sends it with an approved WhatsApp **authentication** template, stores it hashed, expires it after 10 minutes and allows 5 tries. It returns only a reference to the browser. Stop returning the code from `sendOtp()` and remove it from `src/components/forms/OtpForm.tsx` and the admin sign-in. |
| Booking confirmed (client and professional) | after payment: `createBooking()` in `src/services/bookings.ts` | Utility template: expert, date, time, booking ID. |
| Call reminder, 1 hour before | scheduled job | The account page has a "Call reminders on WhatsApp" setting (`prefs:<email>`). |
| Waitlist ("Notify me" for a fully booked expert) | `notify` records | Message when that expert opens new slots. The admin Inbox → Waitlists has a manual WhatsApp button. |
| Application approved or rejected | admin approve or reject | Optional; the reason is stored on the application. |
| Chat buttons and service quotes | `whatsappLink()` in `src/services/settings.ts` | Plain wa.me links to the business number in Settings (currently 916354829011). These need no API. |

Use the WhatsApp Cloud API (Meta) or a Business Solution Provider. Templates need approval before use.

## 8. Razorpay

- **Integration point:** `pay()` in `src/services/payments.ts`. Today it pretends to pay and resolves after a second.
- **Flow:**
  1. When the client presses Pay, call your server to create a Razorpay **order** for the fee. Read the fee from Settings, ₹590 by default, which is 59000 paise. At the same time, lock the slot.
  2. Open **Razorpay Checkout** (`https://checkout.razorpay.com/v1/checkout.js`) with that order ID, prefilled with the client's name, email and phone.
  3. On success, send `razorpay_payment_id`, `razorpay_order_id` and `razorpay_signature` to your server. **Verify the signature** (HMAC-SHA256 with your key secret).
  4. Only then create the booking, assign the invoice number and send the confirmations. Resolve `pay()` with `{ paymentId, method }`.
  5. Add the `payment.captured` **webhook**, so a booking is still created if the browser closes after paying.
- **Refunds:** the admin's Refund and "Cancel and refund" actions (`src/pages/admin/`) must call the Razorpay Refunds API. Mark the booking refunded only after Razorpay confirms.
- **Payouts to professionals:** the amount per consultation and the payout cycle are not decided yet (placeholder on `/for-professionals`). Razorpay Route is an option.
- **Keys:** keep the key secret on the server only.

## 9. Email

- **Admin sign-in codes** (section 6).
- **Optional:** welcome email, booking confirmation and invoice, and replies to Contact messages. The admin Inbox currently opens the admin's own mail program.
- Use a transactional email service with SPF, DKIM and DMARC set up for counsellore.com.

## 10. Invoices

- **Page:** `src/pages/account/InvoicePage.tsx`.
- **Seller block** (from the GST registration, set in Settings → Invoice details):
  - Counsellore LLP, Vesu, Surat, Gujarat 395007
  - GSTIN 24AAVFC8861G1ZY, state code 24 (Gujarat)
- **Line item:** HSN 998311 (management consultancy services). Invoices are issued to the individual client by name; there are no B2B invoices.
- **Amounts:** the fee includes GST, so ₹590 = ₹500 taxable + ₹90 GST.
- **To do on the server:**
  - **Invoice numbers:** `CNS/<FY>/<4-digit number>` (for example CNS/26-27/0001), assigned by the server in strict sequence per financial year. The browser currently counts them.
  - **CGST + SGST or IGST:** the invoice shows 18% GST as one line. Splitting it needs the client's state, so collect the client's state at booking or sign-up and print the split.
  - **PDF:** "Print or save as PDF" uses the browser. Consider generating and emailing a PDF from the server.
- **Records:** keep invoice and payment records even when a client deletes their account. The site already does this.

## 11. Files

- **Professional applications:** `/for-professionals` asks for a membership certificate, PAN card, bank proof, and optionally a certificate of practice and GST certificate. Today only the file names are kept.
  - Store the files in **private** storage, never in the public web root.
  - Scan them, and let only admins open them through short-lived links in the application review screen (`src/pages/admin/ProfessionalsPage.tsx`).
  - They contain identity and bank documents: handle them under the privacy policy.
- **Professional photos:** uploaded and cropped in the dashboard to a 320×320 JPEG. Today it is kept as text inside the profile record. Store it as a file and keep its address instead.
- **Insights covers:** uploaded in the admin post editor and shrunk to 960 px wide. Same approach.

## 12. Demo-only parts to remove or switch off

| What | Where |
|---|---|
| One-time codes shown on screen ("Demo build: …") | `src/services/otp.ts`, `src/components/forms/OtpForm.tsx` |
| Payment simulation | `src/services/payments.ts` |
| Professional sign-in "Your Counsellore profile" picker | `src/pages/auth/ProSignIn.tsx` |
| Admin sign-in accepting any password, plus its explanatory note | `src/pages/admin/AdminLoginPage.tsx` |
| Browser-side password hashing | `src/lib/password.ts` (move to server) |
| Generated availability for experts with no saved schedule | `slotsFor()` in `src/services/experts.ts`, `firstFree` in `src/data/experts.ts` |
| Backup, restore and "Erase all data" in admin Settings | `src/services/backup.ts` (replace with server backups) |
| `#admin` shortcut and the footer "Admin" link | `src/app/RootLayout.tsx`, `src/components/layout/SiteFooter.tsx` (if you don't want the admin entrance public) |

## 13. Content still to fill in

Highlighted in yellow on the pages:

- `src/content/legal/terms.md`: website URL, city and state, city, company name and registered address.
- `src/content/legal/privacy.md`: region, retention period (10 years), response time (1 month).
- `src/pages/company/ForProfessionalsPage.tsx` FAQ: payout amount per consultation and payout cycle.
- **Expert photos:** professionals upload their own in their dashboard.

Text between `==` marks is what shows in yellow.

## 14. Old addresses to redirect (301)

| Old (current site) | New |
|---|---|
| `index.php` | `/` |
| `team.php`, `book_appointment.php` | `/experts` |
| `ca.php`, `cs.php`, `law.php` | `/chartered-accountants`, `/company-secretaries`, `/lawyers` |
| `about.php` | `/about` |
| `insights.php` | `/insights` |
| `user/user.php`, `user/register.php` | `/login` |
| `professional/proflogin.php` | `/login?pro=1` |
| `professional/profreg.php` | `/for-professionals` |
| `user/appointment_history.php`, `user/invoice.php`, `user/update_profile.php` | `/account` |
| `professional/professional_dashboard.php` and the other professional pages | `/pro-dashboard` |
| `privacy-policy.php`, `refund-policy.php`, terms pages | `/privacy`, `/refund`, `/terms` |
| blog detail pages | `/articles/<slug>` (slugs in `src/data/insights.ts`) |

Also add a `sitemap.xml` and `robots.txt` (disallow `/admin/`), and set the canonical domain.

Addresses ending in `.html` from the earlier version redirect to the same address without it.

## 15. Security checklist

- Validate every input on the server; the browser checks are only for convenience.
- Escape output: the front end already escapes data it inserts, so keep it that way in any server templates.
- Add a Content-Security-Policy. The site loads Google Fonts (fonts.googleapis.com, fonts.gstatic.com), and Razorpay Checkout needs checkout.razorpay.com.
- Rate-limit sign-in, code requests, the Contact form, the Join form and the newsletter form.
- Use HTTPS everywhere and HSTS.
- Keep secrets (Razorpay, WhatsApp, email) out of the front end and the repository.
- Keep backups of the database and stored files.

## 16. Test before launch

- **Booking as a new client:** choose a time, enter details, WhatsApp code and password, pay through Razorpay test mode, see the confirmation. Check the client and professional got WhatsApp messages and the invoice is correct (number, GST, HSN).
- **Booking while signed in**, and booking with an existing email while signed out (no sign-in happens).
- **Client account:** reschedule, cancel, invoice, profile phone change with a code, forgot password.
- **Professional:**
  - apply on the Join form with documents, then approve in admin
  - sign in, set the schedule (repeat on and off), add a day off
  - add a photo, bio and specialisations, and see them on the listing
- **Admin:**
  - sign in with password and email code
  - cancel and refund a booking (the money comes back in Razorpay)
  - suspend a professional (they disappear and can't sign in)
  - block a client
  - publish and hide a post, edit a service
  - change the fee (it shows everywhere)
- **Phones:** every page at 375 px wide, nothing scrolls sideways.
- **Code:** `npm run lint` and `npm run build` finish without errors. Run both after any change.

## 17. Editing, preview and deploy

- **Guides and legal pages:** edit the Markdown in `src/content/`.
- **Experts, services, tax deadlines:** edit the lists in `src/data/`.
- **Everything else:** each page has its component in `src/pages/` and its styles in `src/styles/pages/`.

```
npm run dev      # http://localhost:5173
npm run build    # type-check and build into dist
npm run preview  # serve the built site
```

## Deploying on Vercel

Import the GitHub repo into Vercel and keep the default settings. `vercel.json` already sets the build command and the `dist` output folder. Every push to `main` deploys again.
