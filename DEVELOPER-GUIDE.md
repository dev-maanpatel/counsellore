# Counsellore website: developer handoff

> **Updated December 2026:** the backend is built. Read `BACKEND.md` first. Sections 2 to 6, 10 and 12 below describe the old browser-only version; sections 7 and 8 (WhatsApp, Razorpay) are the next step.

> **The complete, printable guide is DEVELOPER-GUIDE.docx** (Word, 54 pages: setup, database, API, sign-in, WhatsApp, Razorpay, invoices and GST, security, hosting, testing, launch day and after launch). This file is the short summary.

This folder is the new counsellore.com: every page, the client and professional areas, and an admin portal. The front end is finished. What it needs to go live is a server behind it: a database, real sign-in, WhatsApp messages, Razorpay payments, email and file storage. This guide says exactly where each one plugs in.

## 1. What is in this folder

| Folder or file | What it is | Upload to the server? |
|---|---|---|
| `website/` | The complete site: HTML, CSS, JavaScript and images. No framework, no build step. | Yes, as the web root. |
| `website/admin/` | The admin portal (sign-in, then appointments, professionals, clients, Insights posts, services, inbox, payments, settings, activity log). | Yes, but protect it (section 6). |
| `tools/` | Python scripts that regenerate some pages from content files, and a link checker. | No. Keep for editing content. |
| `docs-site-notes.md` | Page list, the admin portal's features, and **the shape of every stored record**. Read it alongside this guide. | No. |
| `DEVELOPER-GUIDE.docx` | The complete guide, in Word, ready to print. | No. |
| `DEVELOPER-GUIDE.md` | This short summary. | No. |

**Preview it locally:** open `website/index.html` in a browser, or run `npm run dev` from this folder, then open http://localhost:5173. Everything works with test data saved in the browser.

## 2. How it works today

- Plain HTML pages with shared scripts in `website/assets/`. The header and footer are injected by `assets/site.js` (make them server includes if you prefer).
- **All data goes through one layer: `CL.store` in `assets/core.js`.** Today it saves to the browser's `localStorage`. Bookings, accounts, applications, messages, settings and everything else are read and written there, and the admin portal reads the same data. Going live means replacing this layer with calls to your API. The record shapes are listed in `docs-site-notes.md` ("Data").
- Helpers built on it: `CL.session` (who is signed in), `CL.bookings` (bookings and taken slots), `CL.settings()` (fee, contacts, invoice details).
- Pages render immediately from data that is already present. With an API, either preload the data a page needs before its script runs, or make the reads async.

## 3. Go-live checklist

1. **Hosting:** upload `website/` to the web root on HTTPS at counsellore.com. Set `404.html` as the not-found page.
2. **Backend and database:** build the API and tables for the records in `docs-site-notes.md`. Replace `CL.store` with API calls (section 4).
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

Everything the site stores is listed in `docs-site-notes.md` under "Data", with the shape of each record. Suggested tables and who may use them:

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

- **Availability:** `CL.slotsFor()` in `assets/data.js` gives the open times for an expert on a date. It uses the professional's saved schedule (`schedule:<id>`, including days off and the "repeat every week" option), minus booked slots. Professionals who never saved a schedule get a generated pattern (`firstFree` and a hash). That is demo data: on the live site, show only real schedules.
- **Double booking:** the browser checks the slot before payment, but two people can still pay for the same slot at once. Lock the slot on the server when creating the Razorpay order, and confirm it when payment succeeds.
- **The expert list** (`BASE_EXPERTS` in `assets/data.js`) holds the current team, taken from the live team page. Approved applications are added to it. On the live site, this list comes from the professionals table.
- **Insights:** the 19 guides are static pages in `website/articles/`, edited directly as HTML. Posts written in the admin portal are shown by `website/articles/post.html?id=…`, using Markdown that `assets/markdown.js` renders safely.
- **Shared demo database:** `assets/core.js` has a section "Shared demo database (claude.ai artifact db)" used only for the online preview. It does nothing elsewhere. Delete it when you connect your API.

## 5. Accounts and sign-in

**Clients** (`login.html`, `assets/pages/login.js`, `account.html`):

- **Create account:** name, email, WhatsApp number and password, then a WhatsApp code. The account works only once the number is verified.
- **Booking without an account:** after the details step, the client enters a WhatsApp code and sets a password on the same step. This creates a verified account and signs them in.
- **Email that already has an account, not signed in:** they can book with no code. The booking is added to that account, but nobody is signed in and the account's details are not changed.
- **Forgot password:** a WhatsApp code to the account's number, then a new password.
- **Changing the phone number** on the account page needs a code sent to the new number.
- **Blocked clients** (admin) cannot sign in or book.

**Professionals** (`login.html?pro=1`, `pro-dashboard.html`): there is no "create account" here; professionals apply on `for-professionals.html` and an admin approves them.

- The sign-in page has a **"Your Counsellore profile" picker. It is a demo stand-in: remove it**, and link each professional's login to their expert record on the server.
- Suspended professionals cannot sign in.

**Passwords:** today they are hashed in the browser (`CL.pw`, PBKDF2) only because there is no server. On the live site:

- send passwords over HTTPS
- hash them on the server with bcrypt or Argon2
- keep sessions in secure, httpOnly, SameSite cookies
- protect forms against CSRF
- limit sign-in and code attempts

## 6. Admin portal

- **Sign-in** (`admin/login.html`): email and password, then a 6-digit code sent to that email. A session must pass both steps (`mfa` on the session). Today any password of 8 or more characters works for an email on the admin list, and the code is shown on screen: both must be checked by the server.
- **The admin list** is managed in Settings → Admin team.
- **Security:**
  - Every admin API call must check the server session and role; hiding the page is not enough.
  - Consider restricting `/admin/` by IP or basic auth as an extra layer.
  - Add `<meta name="robots" content="noindex">`; it is already on the admin pages.
- **The activity log** (`audit`) should be written by the server on each admin action, not by the browser.

## 7. WhatsApp

| What | Where in the code | Notes |
|---|---|---|
| One-time codes: sign-up, booking, sign-in of unverified accounts, forgot password, phone change | `CL.otp.send()` and `CL.otp.verify()` in `assets/core.js` (marked INTEGRATION POINT) | The server generates the code, sends it with an approved WhatsApp **authentication** template, stores it hashed, expires it after 10 minutes and allows 5 tries. It returns only a reference to the browser. Set `CL.otp.DEMO = false` so codes are never shown on screen. |
| Booking confirmed (client and professional) | after payment, in `assets/booking.js` | Utility template: expert, date, time, booking ID. |
| Call reminder, 1 hour before | scheduled job | The account page has a "Call reminders on WhatsApp" setting (`prefs:<email>`). |
| Waitlist ("Notify me" for a fully booked expert) | `notify` records | Message when that expert opens new slots. The admin Inbox → Waitlists has a manual WhatsApp button. |
| Application approved or rejected | admin approve or reject | Optional; the reason is stored on the application. |
| Chat buttons and service quotes | `CL.wa()` in `assets/data.js` | Plain wa.me links to the business number in Settings (currently 916354829011). These need no API. |

Use the WhatsApp Cloud API (Meta) or a Business Solution Provider. Templates need approval before use.

## 8. Razorpay

- **Integration point:** `CL.pay()` near the top of `assets/booking.js`. Today it pretends to pay and resolves after a second.
- **Flow:**
  1. When the client presses Pay, call your server to create a Razorpay **order** for the fee. Read the fee from Settings, ₹590 by default, which is 59000 paise. At the same time, lock the slot.
  2. Open **Razorpay Checkout** (`https://checkout.razorpay.com/v1/checkout.js`) with that order ID, prefilled with the client's name, email and phone.
  3. On success, send `razorpay_payment_id`, `razorpay_order_id` and `razorpay_signature` to your server. **Verify the signature** (HMAC-SHA256 with your key secret).
  4. Only then create the booking, assign the invoice number and send the confirmations. Resolve `CL.pay()` with `{ paymentId, method }`.
  5. Add the `payment.captured` **webhook**, so a booking is still created if the browser closes after paying.
- **Refunds:** the admin's Refund and "Cancel and refund" actions (`assets/admin/people.js`) must call the Razorpay Refunds API. Mark the booking refunded only after Razorpay confirms.
- **Payouts to professionals:** the amount per consultation and the payout cycle are not decided yet (placeholder on `for-professionals.html`). Razorpay Route is an option.
- **Keys:** keep the key secret on the server only.

## 9. Email

- **Admin sign-in codes** (section 6).
- **Optional:** welcome email, booking confirmation and invoice, and replies to Contact messages. The admin Inbox currently opens the admin's own mail program.
- Use a transactional email service with SPF, DKIM and DMARC set up for counsellore.com.

## 10. Invoices

- **Page:** `invoice.html` and `assets/pages/invoice.js`.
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

- **Professional applications:** `for-professionals.html` asks for a membership certificate, PAN card, bank proof, and optionally a certificate of practice and GST certificate. Today only the file names are kept.
  - Store the files in **private** storage, never in the public web root.
  - Scan them, and let only admins open them through short-lived links in the application review screen (`assets/admin/people.js`).
  - They contain identity and bank documents: handle them under the privacy policy.
- **Professional photos:** uploaded and cropped in the dashboard to a 320×320 JPEG. Today it is kept as text inside the profile record. Store it as a file and keep its address instead.
- **Insights covers:** uploaded in the admin post editor and shrunk to 960 px wide. Same approach.

## 12. Demo-only parts to remove or switch off

| What | Where |
|---|---|
| One-time codes shown on screen ("Demo build: …") | `CL.otp` in `assets/core.js`: replace `send`/`verify`, set `DEMO = false` |
| Payment simulation | `CL.pay()` in `assets/booking.js` |
| Professional sign-in "Your Counsellore profile" picker | `login.html` (`#pro-who`), `assets/pages/login.js` |
| Admin sign-in accepting any password, plus its explanatory note | `admin/login.html` |
| Browser-side password hashing | `CL.pw` in `assets/core.js` (move to server) |
| Shared demo database sync and the `window.name` storage fallback | `assets/core.js`, Storage and "Shared demo database" sections |
| Generated availability for experts with no saved schedule | `CL.slotsFor()` and `firstFree` in `assets/data.js` |
| Backup, restore and "Erase all data" in admin Settings | `assets/admin/business.js` (fine for the demo; replace with server backups) |
| `#admin` shortcut and the footer "Admin" link | `assets/site.js` (remove the footer link if you don't want the admin entrance public) |

## 13. Content still to fill in

Highlighted in yellow on the pages:

- `terms.html`: website URL, city and state, city, company name and registered address.
- `privacy.html`: region, retention period (10 years), response time (1 month).
- `for-professionals.html` FAQ: payout amount per consultation and payout cycle.
- **Expert photos:** professionals can now upload their own. For the existing team, save photos as `website/assets/experts/<id>.jpg` and set `photo: true` on that expert in `assets/data.js`.

The legal pages are plain HTML: edit them directly. The original policy text is in `tools/content/*.txt`.

## 14. Old addresses to redirect (301)

| Old (current site) | New |
|---|---|
| `index.php` | `/` |
| `team.php`, `book_appointment.php` | `experts.html` |
| `ca.php`, `cs.php`, `law.php` | `chartered-accountants.html`, `company-secretaries.html`, `lawyers.html` |
| `about.php` | `about.html` |
| `insights.php` | `insights.html` |
| `user/user.php`, `user/register.php` | `login.html` |
| `professional/proflogin.php` | `login.html?pro=1` |
| `professional/profreg.php` | `for-professionals.html` |
| `user/appointment_history.php`, `user/invoice.php`, `user/update_profile.php` | `account.html` |
| `professional/professional_dashboard.php` and the other professional pages | `pro-dashboard.html` |
| `privacy-policy.php`, `refund-policy.php`, terms pages | `privacy.html`, `refund.html`, `terms.html` |
| blog detail pages | `articles/<slug>.html` (slugs in `tools/content/insights.json`) |

Also add a `sitemap.xml` and `robots.txt` (disallow `/admin/`), and set the canonical domain.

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
- **Links:** `npm run check` reports OK. Run it after any change.

## 17. Editing pages, preview and deploy

All pages in `website/` are plain HTML and are edited directly: there is no build step. The guides, service pages and legal pages were first generated from the source text in `tools/content/`, which is kept for reference only.

```
npm run dev     # preview at http://localhost:5173 (Node 18+, no install needed)
npm run check   # checks every local link resolves
```

## Deploying on Vercel

Import the GitHub repo into Vercel and keep the default settings. `vercel.json` already sets the output folder to `website` and runs the link check as the build. Every push to `main` deploys again.
