# Grun Shisha: seats and reservations

- **Public page** (`/`): live seat availability and online booking for 1 to 8 people. Share this link on Instagram and Google Maps.
- **Staff page** (`/staff/`): for the shop iPad. PIN login, table status, reservation list, alerts for new bookings.
- Japanese by default, English with the EN button.

Runs on Cloudflare Workers with static assets, Pages Functions, and a Cloudflare D1 database.
Customers' names and notes are only visible to logged-in staff.

## Set it up (about 15 minutes)

1. **Create a free Cloudflare account** at dash.cloudflare.com.
2. **Create the database.** Storage & Databases → D1 → Create database. Name it `grun-reservation`.
   Open it, go to the Console tab, paste the whole of `migrations/0001_init.sql` and run it.
   Set `database_id` in `wrangler.jsonc` to this database's ID.
3. **Create the Worker.** Workers & Pages → Create → Workers Builds → connect this repository.
   - Set the Worker name to exactly `reservation-application-staff-customers`.
   - Set the Root directory to the repository root (the folder containing `wrangler.jsonc` and `functions/`).
   - Set the build command to `npm run build` and the deploy command to `npx wrangler deploy`.
4. **Set the secrets.** In the Worker settings, open Variables and Secrets → Add (type: Secret):
   - `STAFF_PIN`: the PIN staff type on the iPad (for example 6 digits)
   - `SESSION_SECRET`: a long random string (30+ characters)
5. **Redeploy** (Deployments → the latest one → Retry deployment) so the binding and secrets take effect.
6. **On the iPad:** open `https://<your-site>/staff/` in Safari, log in, then Share → Add to Home Screen.
   It then opens full screen like an app and keeps the screen awake while open.
7. **Instagram and Google Maps:** use `https://<your-site>/` as the link in the Instagram bio and as the website or reservation link in the Google Business Profile.

Never put the PIN or secret in the code. They live only in Cloudflare.

## Changing the rules

All booking rules are at the top of `shared/logic.js`:
opening hours per weekday (`HOURS`), seats per table (`DEFAULT_CAP`, or change per table on the iPad),
how long a booking holds a table (`DUR_MIN`, 120 minutes), how far ahead guests can book (`HORIZON_DAYS`),
and which tables can be joined for big groups (`BLOCKS`). Times are Japan time.
The shop name is in `public/index.html` and `public/staff/index.html`.

## How it works

- Guests see only each table's status, never names. Bookings are assigned to a table automatically (smallest table that fits, or two joined tables for 5 to 8).
- The pages refresh by themselves: every 4 seconds on the staff iPad, every 15 seconds for guests.
- Staff login lasts 30 days on the iPad. Ten wrong PINs from one address lock login for 15 minutes.

## Limits

- Alerts for new bookings (toast and optional sound) only work while the staff page is open on the iPad.
  There are no push notifications when the iPad is asleep or the page is closed.
- The staff PIN is shared by everyone. To change it, edit `STAFF_PIN` in Cloudflare; everyone logs in again after the next login expiry, or immediately if you also change `SESSION_SECRET`.
