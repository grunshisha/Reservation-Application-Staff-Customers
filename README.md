# Grun Shisha: seats and reservations

- **Public page** (`/`): live seat availability and online booking for 1 to 4 people. Share this link on Instagram and Google Maps.
- **Staff page** (`/staff/`): for the shop iPad. PIN login, table status, reservation list, alerts for new bookings.
- Japanese by default, English with the EN button.

Runs on Cloudflare Pages (the pages and the server code) with a Cloudflare D1 database. One account, no build step.
Customers' names and notes are only visible to logged-in staff.

## Set it up (about 15 minutes)

1. **Create a free Cloudflare account** at dash.cloudflare.com.
2. **Create the database.** Storage & Databases → D1 → Create database (any name, for example `grun-reservation`).
   The app creates its own tables the first time it is used. `migrations/0001_init.sql` holds the same tables if you ever want to create them by hand.
3. **Create the site.** Workers & Pages → Create → Pages → Connect to Git → pick this repository.
   - Framework preset: None
   - Build command: leave empty
   - Build output directory: `public`
4. **Connect the database** (this is a Pages project, so there is no `wrangler` file in the repo; do not add one). Project → Settings → Bindings → Add → D1 database.
   Variable name must be exactly `DB`. Pick the database you created in step 2.
5. **Set the secrets.** Settings → Variables and Secrets → Add (type: Secret):
   - `STAFF_PIN`: the PIN staff type on the iPad (for example 6 digits)
   - `SESSION_SECRET`: a long random string (30+ characters)
6. **Redeploy** (Deployments → the latest one → Retry deployment) so the binding and secrets take effect.
7. **On the iPad:** open `https://<your-site>/staff/` in Safari, log in, then Share → Add to Home Screen.
   It then opens full screen like an app and keeps the screen awake while open.
8. **Instagram and Google Maps:** use `https://<your-site>/` as the link in the Instagram bio and as the website or reservation link in the Google Business Profile.

Never put the PIN or secret in the code. They live only in Cloudflare.

## Holidays, festivals and sudden problems (staff iPad)

On the staff page, tap **営業日の設定 / Opening days**:
- Tap a date, then choose **Closed**, **Open with custom hours** (for a festival or a normally closed day), or **Normal hours** to undo.
- A staff-only note can be added to any date. Customers never see notes.
- **Pause online booking** stops all new customer bookings right away. The public page shows a notice instead of the form. Staff can still add bookings. Tap **Resume** (also shown as a banner on the staff screen) to turn it back on.
- Closing a date does not cancel bookings already made. The screen shows how many there are so staff can contact those guests.

## Changing the rules

All booking rules are at the top of `shared/logic.js`:
the normal opening hours per weekday (`HOURS`), seats per table (`DEFAULT_CAP`, 1; or change a table on the iPad with the Seats per table button),
how long a booking holds a table (`DUR_MIN`, 120 minutes), how far ahead guests can book (`HORIZON_DAYS`), the biggest group that can reserve (`MAX_PARTY`, 4),
and which corner table groups are prioritized (`BLOCKS`). Three-person parties prioritize 1–3, then 6–8; four-person parties prioritize 1–4, then 5–8. Times are Japan time.
The shop name is in `public/index.html` and `public/staff/index.html`.

## How it works

- Guests see only the number of seats open right now. They never see tables, table numbers or other guests' names. Bookings are assigned to a table automatically (the smallest table that fits, or several tables kept together when a group needs more than one seat).
- The pages refresh by themselves: every 4 seconds on the staff iPad, every 15 seconds for guests.
- Staff login lasts 30 days on the iPad. Ten wrong PINs from one address lock login for 15 minutes.

## Limits

- Alerts for new bookings (toast and optional sound) only work while the staff page is open on the iPad.
  There are no push notifications when the iPad is asleep or the page is closed.
- The staff PIN is shared by everyone. To change it, edit `STAFF_PIN` in Cloudflare; everyone logs in again after the next login expiry, or immediately if you also change `SESSION_SECRET`.
