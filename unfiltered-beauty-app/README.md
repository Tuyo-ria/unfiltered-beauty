# Unfiltered Beauty: booking website and studio app

Two pages in one project:

- `/` the customer website: prices, the lash special, group booking, aftercare, map and the booking form.
- `/admin.html` the studio app for the owner: sign in, see appointments, mark booking fees as paid, send WhatsApp reminders, set opening days and closed dates, switch the special on or off.

Both install on a phone's home screen. Hosting: Vercel (free). Database and login: Supabase (free). Code: GitHub.

## Files

| File | What it does |
| --- | --- |
| `index.html`, `app.js` | Customer website |
| `admin.html`, `admin.js` | Owner app |
| `config.js` | Prices, specials, rules, phone, address, social links, Supabase keys |
| `supabase.sql` | Creates the database tables and security rules |
| `styles.css` | Look of both pages |
| `manifest.webmanifest`, `admin.webmanifest`, `sw.js`, `icon-*.png` | Home screen install |
| `vercel.json` | Hosting settings |

## Step 1. Supabase (database)

1. Go to supabase.com, sign in, click **New project**. Choose a name, a strong database password and the region closest to Namibia. Wait until it finishes.
2. Open `supabase.sql` in VS Code. Find `HER-EMAIL@EXAMPLE.COM` and replace it with the email she will sign in with. Save.
3. In Supabase click **SQL Editor** > **New query**, paste the whole file and press **Run**. You should see "Success".
4. Click **Authentication** > **Users** > **Add user** > **Create new user**. Enter her email and a password and tick **Auto Confirm User**. Use the same email as in step 2.
5. Then **Authentication** > **Sign In / Providers** and turn **off** "Allow new users to sign up". This stops strangers making accounts.
6. Click **Project Settings** > **API**. Copy the **Project URL** and the **anon public** key.
7. Open `config.js` and paste them over `PASTE_YOUR_SUPABASE_URL_HERE` and `PASTE_YOUR_SUPABASE_ANON_KEY_HERE`. The anon key is meant to be public. Never paste the `service_role` key anywhere in this project.

## Step 2. GitHub (code)

In VS Code open this folder, then in the terminal:

```
git init
git add .
git commit -m "Unfiltered Beauty site"
git branch -M main
git remote add origin https://github.com/YOUR-NAME/unfiltered-beauty.git
git push -u origin main
```

Create the empty repository `unfiltered-beauty` on github.com first (no README, no .gitignore), and replace `YOUR-NAME` with your GitHub name.

## Step 3. Vercel (hosting)

1. Go to vercel.com and sign in with GitHub.
2. Click **Add New** > **Project**, pick the `unfiltered-beauty` repository and press **Deploy**. No settings need changing: it is a plain static site.
3. Vercel gives you a link like `unfiltered-beauty.vercel.app`. That is the customer link.
4. The owner app is the same link with `/admin.html` on the end.

From now on, every `git push` updates the live site by itself.

### Your own web address

`vercel.app` links are free. For something like `unfilteredbeauty.com` or a `.na` address, buy the name from a domain seller, then in Vercel open the project > **Settings** > **Domains** > **Add** and follow the steps it shows.

## Step 4. Put it on her phone

- Android (Chrome): open `your-link/admin.html`, tap the three dots, then **Install app** or **Add to Home screen**.
- iPhone (Safari): open the link, tap **Share**, then **Add to Home Screen**.

Do this once for the studio app (`/admin.html`) and, if you like, once for the customer site. Customers can also add the customer site to their home screen the same way.

## Step 5. Test before you share the link

1. Open the customer link on a phone, book the lash special for tomorrow and tap **Request this slot**.
2. Open `/admin.html`, sign in and check the booking is there with a **Special** tag and **Fee due**.
3. Tap **Mark fee paid**. The booking turns to **Confirmed**.
4. Try a group booking and the cat eye extra.
5. Delete or cancel your test bookings.

## Everyday use

- **Change prices, rules or links:** edit `config.js`, then `git add .`, `git commit -m "update"`, `git push`.
- **Opening days, hours, times, closed dates and the special on/off switch:** in the owner app, under "Opening days, hours, closed dates and the special". No code needed.
- **Special:** it starts switched off. To run one, tick "Show the lash special and group booking on the website" and save. To end it, untick and save. The special prices are in `config.js` (the services marked `special: true`).
- **Special over:** untick "Show the lash special and group booking on the website" and save.

## How bookings work

A customer picks a service, date and time. The booking is saved to Supabase as **Pending** with the fee unpaid, and the confirmation screen has a **Send on WhatsApp** button. A time that is already booked cannot be picked again. If the database is unreachable, the customer can still send the booking on WhatsApp.

Customers can never read other people's bookings. Only the signed-in owner can read, change or delete them.

## Good to know

- Supabase free projects can pause after about a week with no activity. If the site stops saving bookings, open the Supabase dashboard and restore the project.
- Anyone can send booking requests, so a prankster could fill the slots. If that happens, the owner can cancel those bookings in the app.
- The Instagram, TikTok, phone number and address in `config.js` came from her posters and messages. Paste her Google Maps share link into `mapUrl` to make the map pin exact.

## If you already ran supabase.sql before the address and hours changed

The database keeps the old opening hours and times until you change them. Either change them in the studio app (Opening days, hours, closed dates and the special), or run this once in Supabase > SQL Editor:

```
update public.settings
set hours_text = 'Mon to Sat, 09:00 to 19:00',
    slots = '{09:00,10:00,11:00,12:00,13:00,14:00,15:00,16:00,17:00,18:00}',
    special_on = false
where id = 1;
```
