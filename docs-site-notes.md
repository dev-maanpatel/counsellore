# Counsellore website (v2) and admin portal

> These notes describe the earlier plain HTML version in `website/`. The features are the same in the React app; for its files, commands and data see `README.md` and `DEVELOPER-GUIDE.md`.

The working Counsellore website, with a back-office admin portal. Montserrat headings, Inter text, teal `#086F65`. The logo always carries the tagline "Your Business. Our Expertise." (see `CLAUDE.md`).

Everything works as a static site, including inside sandboxed viewers that block browser storage (data is then kept for the visit in the tab): open `index.html`, or serve the folder (`npm run dev`). With no server, data is kept in the visitor's browser (`localStorage`, keys starting `counsellore:`). The website and the admin portal share that data, so something done on one shows on the other straight away (in the same browser). On the live PHP site, each read and write maps to a database call. The record shapes are listed below.

## Website pages

| Page | File | Replaces on the live site |
|---|---|---|
| Home (how it works, experts, deadlines calendar) | `index.html` | `index.php` |
| Find an expert, with booking | `experts.html` | `team.php`, `book_appointment.php` |
| Services (quotes on WhatsApp) | `services.html` | new |
| Chartered Accountants, Company Secretaries, Lawyers | `chartered-accountants.html`, `company-secretaries.html`, `lawyers.html` | `ca.php`, `cs.php`, `law.php` |
| About, Contact | `about.html`, `contact.html` | `about.php`, contact section |
| Insights | `insights.html` | `insights.php` |
| The 18 guides, in full | `articles/<slug>.html` | blog detail pages |
| Posts written in the admin portal | `articles/post.html?id=<id>` | blog detail page |
| Sign in, create account, reset password | `login.html` (`?pro=1` for professionals) | `user/user.php`, `user/register.php`, `professional/proflogin.php` |
| Client account (consultations, invoices, profile) | `account.html` | `user/appointment_history.php`, `user/invoice.php`, `user/update_profile.php` |
| Tax invoice | `invoice.html?id=<booking>` | `user/invoice.php` |
| For professionals, with application | `for-professionals.html` | `professional/profreg.php` |
| Professional dashboard (appointments, schedule, profile) | `pro-dashboard.html` | `professional/*` |
| Terms, Privacy, Refund, Not found | `terms.html`, `privacy.html`, `refund.html`, `404.html` | policy pages |

`article.html?a=<slug>` (the old address) forwards to `articles/<slug>.html`.

## Shared demo database (claude.ai link only)

On the claude.ai preview link, the site saves to a database attached to the link, so an application, booking or message sent from any device shows up in the admin portal. Each record is one document (`assets/core.js`, "Shared demo database"). Opened anywhere else, the site keeps data in the browser as before. Who can do what, by their access level on the link:

| Data | Read | Write |
|---|---|---|
| Settings, posts, guide and service edits, suspensions, listed professionals | Everyone who can open the link | Owner and Editors |
| Schedules, professional profiles, taken time slots (no names), invoice counter | Everyone | Owner, Editors, members of your organisation |
| Bookings, client accounts and profiles, applications, messages, waitlists, subscribers | Owner, Editors, members of your organisation | Same |
| Blocks | Owner, Editors, members | Owner and Editors |
| Suspension notes, activity log | Owner and Editors | Owner and Editors |

Guests from outside the organisation can browse but cannot save to the shared data: what they submit stays in their own browser and they are told so. Use test details only, never real applicants' documents or numbers.
## WhatsApp verification

- **Creating an account:** the client enters name, email, WhatsApp number and password, then a 6-digit code sent on WhatsApp. The account only works once the code is entered. Signing in to an account that was never verified asks for the code first.
- **Booking without an account:** after the details step, a new client gets a code on WhatsApp. Entering it creates their verified account and signs them in, then they review and pay.
- **Booking with an email that already has an account, while not signed in:** no code, the booking is added to that account, and nobody is signed in. The confirmation asks them to sign in to see it. The account's name and number are never changed by such a booking.
- **Changing the phone number** in the account needs a code sent to the new number.
- **Admin:** Clients shows Verified or Not verified, can filter to unverified accounts, and can mark an account verified by hand (logged).

`CL.otp.send()` and `CL.otp.verify()` in `assets/core.js` are the integration point. In this static build no message is sent and the code is shown on screen, marked as a demo. On the live site they call your server, which sends the code through the WhatsApp Business API (an approved authentication template), stores it hashed, expires it after 10 minutes and allows 5 tries. The browser never sees the real code.

## Passwords

- Clients set a password when creating an account, when booking without an account (on the WhatsApp code step), or through "Forgot password" (a WhatsApp code, then a new password).
- Sign-in checks it. Passwords are stored only as a salted PBKDF2-SHA256 hash (`CL.pw` in `assets/core.js`). On the live site, hash on the server (bcrypt or Argon2) instead.
- Professional sign-in has no "Create account": professionals apply through the Join page.

## Specialisations (major and minor heads)

The list is in `assets/data.js` (`CL.SPECS`), the same as on counsellore.com's registration form. On the Join form and in the professional dashboard, choosing a major head (for example Taxation) opens its minor heads (Direct Taxation, GST, TDS/TCS and so on); each chosen major needs at least one. Saved as `specialisations: [major]` and `subs: { major: [minor] }`. The expert listing shows the major heads as tags and a "Handles ..." line that opens to the full list, and search matches minor heads. Older short tags (such as "Audit") are mapped to their major head (`CL.toMajors`).

## Professional photos

In the professional dashboard, Public profile, a professional uploads a photo, zooms and positions it in a circle, sees it in the preview, and saves it with their profile. It is stored as a small JPEG (about 10 to 30 KB) in `proProfile:<id>` and shown on the expert listing, booking window and dashboard. On the live site, store it as a file and keep its address.

## Admin portal: `admin/`

Sign in at `admin/login.html` with a password and then a 6-digit code sent to the admin email (shown on screen in this build), from the small "Admin" link in the footer, or by adding `#admin` to the end of the site address (this is the way in on a claude.ai preview link, which only accepts a #name). In this static build there is no server to check passwords, so any password of 8 or more characters works for an email on the admin list. The first admin is `admin@counsellore.com`; add more in Settings. **On the live site, sign-in must be checked on the server**, with hashed passwords and a server session.

| Section | What you can do |
|---|---|
| Overview | Calls today, revenue this month, applications and messages waiting, next calls, recent activity |
| Appointments | Search and filter every booking; open one to call the client, move it, mark it completed, cancel it (with a reason, optionally refunding), refund it, add internal notes; export CSV |
| Professionals | Review applications (details, membership number, documents) and approve or reject with a reason. Approved professionals are listed at once and can sign in. Suspend or reactivate anyone listed (they disappear from the site and are signed out); see their calls and fees |
| Clients | Everyone who signed up or booked; block or unblock (blocked clients are signed out and cannot book), delete an account (booking and invoice records are kept); export CSV |
| Insights | Write, edit, preview, publish, hide and delete posts (Markdown, cover upload). Edit the 18 original guides too: title, summary, author, cover, or replace their text |
| Services | Show or hide each service, edit its name, description and timeline, mark it popular |
| Inbox | Contact messages (reply by email, mark replied, archive); waitlists for fully booked experts (message them on WhatsApp); newsletter subscribers (export CSV) |
| Payments | Collected, refunded, net and GST by month; every transaction with its invoice; fees by professional; CSV export for your accountant |
| Settings | Consultation fee, call length, pause bookings, announcement bar, WhatsApp and support contacts, invoice details (name, address, GSTIN, SAC), admin team, backup, restore and erase |
| Activity log | Every admin action, who did it and when; searchable; CSV export |

Changing the fee in Settings updates every price on the site, the booking flow and new invoices. Pausing bookings closes all slots and shows a notice at the top of every page.

## Files

- `assets/site.css`, `assets/app.css`: design system and the signed-in shell. `assets/engine.css`: booking dialog, forms, tables, toasts. `assets/article.css`: article pages. `assets/admin.css`: admin portal.
- `assets/core.js`: helpers used everywhere (storage, session, bookings, form validation, dates, toasts, downloads).
- `assets/data.js`: experts (the base team plus approved applications), availability, guides, services, settings and due dates, all with the admin's changes applied.
- `assets/booking.js`: the booking dialog (choose a time, details, review, pay, confirmation; reschedule; notify me). `CL.pay()` is where Razorpay plugs in.
- `assets/site.js`: shared header and footer (make these `header.php` and `footer.php`), announcement bar, fee text.
- `assets/markdown.js`: safe Markdown for portal posts (all text is escaped first).
- `assets/pages/*.js`: page scripts (account, login, invoice, professional dashboard, article).
- `assets/admin/*.js`: the admin portal (`admin.js` shell and Overview; `people.js`; `content.js`; `business.js`).

## Data (storage key: shape)

| Key | Shape | Written by |
|---|---|---|
| `bookings` | `[{id, expertId, date, time, minutes, fee, status: confirmed/completed/cancelled, question, client:{name,email,phone}, createdAt, invoiceNo, payment:{paidAt, paymentId, method}, refund?:{status, at, by, reason}, cancelledAt?, cancelledBy?, cancelReason?, rescheduledAt?, adminNotes?}]` | booking dialog, account, admin |
| `accounts` | `{email: {name, phone, createdAt, lastSignIn, verified, verifiedAt, verifiedBy?, source?}}` | sign-up, sign-in, booking, admin |
| `profile:<email>`, `prefs:<email>` | `{business, gstin}`, `{remind, deadlines, guides}` | account profile and notifications |
| `applications` | `[{ref, status: pending/approved/rejected, submittedAt, profession, name, membership, email, phone, dob, bio, years, languages, specialisations[], gstin, documents[{type,name,size}], expertId?, decidedAt?, decidedBy?, reason?}]` | join form, admin |
| `proStatus`, `proStatusNote` | `{expertId: 'suspended'}`, `{expertId: {reason, at, by}}` | admin |
| `schedule:<expertId>` | `{week: {0..6: ['10:00', ...]}, off: ['yyyy-mm-dd']}` | professional dashboard |
| `proProfile:<expertId>` | `{bio, languages, years, specs[]}` | professional dashboard |
| `userFlags` | `{email: {blocked, reason, at, by}}` | admin |
| `posts` | `[{id, slug, t, x, cat, by, role, iso, min, cover, body, status: draft/published/unpublished, createdAt, updatedAt, ...}]` | admin |
| `postEdits` | `{slug: {t, x, cat, by, role, iso, cover, body, status}}` | admin (edits to the 18 guides) |
| `serviceEdits` | `{serviceId: {n, x, time, popular, hidden}}` | admin |
| `messages` | `[{ref, at, status: new/replied/archived, who, name, email, phone, topic, message}]` | contact form |
| `notify` | `[{expertId, phone, at}]` | "notify me" in booking |
| `subscribers` | `[{email, at, source}]` | Insights newsletter |
| `settings` | `{fee, callMinutes, bookingsOpen, announcement, waNumber, waDisplay, supportEmail, supportPhone, company:{name,address,gstin,sac}, admins:[{email,name}]}` | admin |
| `audit` | `[{at, by, action, detail}]`, newest first, last 1,000 | admin |

Uploaded documents are not stored in this build (only their names and sizes). On the live site, store them in private storage and link them from the application.

## Still to fill in

- Invoices are issued by Counsellore LLP (GSTIN 24AAVFC8861G1ZY, Vesu, Surat, Gujarat 395007, from the GST registration certificate) to the individual client, with HSN 998311. Change them in admin Settings, Invoice details. Confirm ₹590 = ₹500 + 18% GST.
- Terms: `[insert website URL]`, `[City, State]`, `[City]`, `[Company Name]`, `[Registered Address]`. Privacy: `[Region]`, `[10 years]`, `[1 Month]`.
- For professionals FAQ: payout amount per consultation and payout cycle.
- Expert photos: save as `assets/experts/<id>.jpg` and set `photo: true` in `data.js`.

## Editing pages, preview and deploy

All pages in `website/` are plain HTML and are edited directly: there is no build step. The guides, service pages and legal pages were first generated from the source text in `tools/content/`, which is kept for reference only.

```
npm run dev     # preview at http://localhost:5173 (Node 18+, no install needed)
npm run check   # checks every local link resolves
```

## Deploying on Vercel

Import the GitHub repo into Vercel and keep the default settings. `vercel.json` already sets the output folder to `website` and runs the link check as the build. Every push to `main` deploys again.

A copy of v2 from before the admin portal was added is in `../_archive/v2-static-before-backend/`.
