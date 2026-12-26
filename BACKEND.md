# Counsellore backend

Website (`website/`) + API (`api/`, `server/`) + MongoDB. The website never decides anything itself: prices, free slots, sign-in and admin rights are all checked on the server.

## Run it on this computer

MongoDB must be running on this computer. The `.env` file is already filled in for local testing.

```
npm install
npm run db:setup
npm run create-admin -- you@example.com "Your name"
npm run dev
```

Open the link `create-admin` prints, choose a password, then sign in at http://localhost:5173/admin/login.html. The second step is a 6-digit code sent to the admin's email (set the sender with `npm run email:setup`). Until a sender is set, it is a code from an authenticator app (Google Authenticator).

`DEMO_MODE=true` is test mode: payments are pretend. It is always off on the live site, whatever is set.

## Go live (Vercel + MongoDB Atlas)

1. MongoDB Atlas: create a cluster (Mumbai, ap-south-1), a database user, and under Network Access allow `0.0.0.0/0` (Vercel has no fixed address, so use a long random database password). Turn on backups (paid tiers).
2. Vercel > Project > Settings > Environment Variables, for Production:

| Name | Value |
|---|---|
| `MONGODB_URI` | the `mongodb+srv://...` string from Atlas |
| `MONGODB_DB` | `counsellore` |
| `APP_SECRET` | a new random secret (command in `.env.example`). Keep a copy somewhere safe. **Never change it**: uploaded documents and admin sign-ins stop working |
| `SITE_URL` | `https://counsellore.com` |
| `BIZCHAT_VENDOR_UID`, `BIZCHAT_API_TOKEN` | from the BizChatAPI console |
| `BIZCHAT_OTP_TEMPLATE`, `BIZCHAT_OTP_LANGUAGE` | `cllp_otp`, `en_US` (already the defaults) |
| `SMTP_USER`, `SMTP_PASS` | the Gmail address that sends admin codes, and its App Password |

3. Deploy. The database sets itself up on the first visit. Check `/api/health` says `{"ok":true}`.
4. Make the first admin: put the live `MONGODB_URI`, `APP_SECRET` and `SITE_URL` in `.env` for a moment, run `npm run create-admin`, then put the local values back.
5. Admin > Professionals > Listed: open each expert and make a sign-in link. **Nobody can be booked until they sign in and save their slots.**

Until Razorpay is connected, the live site keeps bookings paused. Without the BizChatAPI keys nobody can sign up or reset a password.

## WhatsApp codes

Codes go only to WhatsApp, never to the screen. Check the keys with `npm run whatsapp:test -- 9876543210` (your own number). If a code is not sent, the reason is in the server log, on a line starting `[whatsapp]`.

## Files

| File | What it does |
|---|---|
| `api/index.js`, `server/app.js` | Entry point: routing, body limits, cross-site check, errors |
| `server/routes/` | `public`, `auth` (sign-in, accounts), `bookings` (and professionals), `admin` |
| `server/booking-core.js` | Slots, holds, confirm, move, cancel, invoice numbers |
| `server/guard.js` | Sessions, rate limits, one-time codes, blocked users, activity log |
| `server/messaging.js` | WhatsApp through BizChatAPI (`sendTemplate`, `sendCode`) |
| `server/mail.js` | Email: the admin sign-in code |
| `server/payments.js` | **Razorpay goes here** (`createOrder`, `verify`, `refund`), plus `CL.pay` in `website/assets/booking.js` |
| `server/views.js` | The data each kind of user may see |
| `server/seed.js` | The first settings and the 19 experts |
| `website/assets/core.js` | `CL.api()` and the page data loaded from `/api/boot.js` and `/api/me.js` |
| `tests/api.test.mjs` | `npm test`: runs on a temporary database, then deletes it |

## Collections

`clients`, `pros` (professional sign-ins), `experts` (listings), `schedules`, `slots`, `bookings`, `counters` (invoice numbers), `applications`, `files` (documents, encrypted), `media` (public pictures), `messages`, `subscribers`, `waitlist`, `posts`, `guides` and `services` (admin edits), `settings`, `admins`, `blocks`, `audit`; short-lived: `sessions`, `otps`, `tickets`, `rates`.

## How a booking works

1. `POST /api/bookings` checks the schedule and fee, then holds the slot for 15 minutes. The slot is the record's `_id`, so MongoDB itself makes a double booking impossible.
2. The client pays.
3. `POST /api/bookings/:id/confirm` checks the payment and confirms. Safe to call twice (browser and payment webhook): one booking, one invoice.

If someone pays after the hold ran out and the time was taken, the booking is saved as cancelled with "Refund due", and shows in the admin portal.

Invoices are `CNS/26-27/0001`. Test bookings use a separate `TEST/` series.

## Lost admin password or phone

Run `npm run create-admin -- the-same@email` again. It gives a new link and disconnects the old phone.
