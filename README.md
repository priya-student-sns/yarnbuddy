# Yarn Buddy – website + admin dashboard

Public site (`index.html`) and a private admin dashboard (`admin.html`) where your client adds, edits and deletes products, uploads photos and sets prices and availability. Data, photos and logins are handled by **Supabase** (free tier is enough). No code editing is needed after setup.

```
index.html          public website            admin.html        admin dashboard
css/style.css       website styling           css/admin.css     dashboard styling
js/script.js        website logic             js/admin.js       dashboard logic
js/supabase.js      ← YOUR credentials go here
js/sample-products.js  preview products (used only until Supabase is connected)
images/             logo, category, product and "Our work" photos
sql/supabase-setup.sql   tables, security rules, storage bucket
sql/seed-products.sql    OPTIONAL: your original 14 products
```

## 1. Create the Supabase project
1. Sign up at https://supabase.com → **New project**. Pick a name (e.g. `yarnbuddy`), a database password (save it), and the region nearest India (e.g. Mumbai).
2. Wait ~2 minutes until it is ready.

## 2. Create the database, security rules and image bucket
1. Left menu → **SQL Editor** → **New query**.
2. Paste the whole of `sql/supabase-setup.sql` → **Run**. This creates the `products` table, the `admins` allow-list, all Row Level Security policies, and the **`product-images`** storage bucket (public read, admin-only write, 5 MB limit). It is safe to run again.
3. *(Optional)* New query → paste `sql/seed-products.sql` → Run, to load your existing 14 products.
4. Check: **Storage** should now list a bucket named `product-images`. (If you ever need to create it by hand: Storage → New bucket → name `product-images` → tick *Public bucket*, then re-run the SQL for the policies.)

## 3. Create the client's admin login
1. **Authentication → Users → Add user → Create new user**. Enter the client's email and a strong password, tick **Auto Confirm User**.
2. **Authentication → Sign In / Providers → Email**: turn **off** "Allow new users to sign up" so nobody else can create accounts.
3. Make that user an admin – SQL Editor, run (use the client's real email):
```sql
insert into public.admins (user_id)
select id from auth.users where email = 'client@example.com'
on conflict do nothing;
```
Only users in the `admins` table can change products or upload images – even a valid login that isn't listed is refused. To remove an admin: `delete from public.admins where user_id = (select id from auth.users where email='...');`

## 4. Get your URL and key
**Project Settings → API** (or **API Keys**):
- **Project URL** (looks like `https://abcdxyz.supabase.co`)
- **anon / publishable key**

## 5. Where to paste them
Open **`js/supabase.js`** and replace the two placeholders:
```js
const SUPABASE_URL      = "YOUR_SUPABASE_PROJECT_URL";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_OR_PUBLISHABLE_KEY";
```
The anon/publishable key is meant to be public; the security rules protect your data. **Never paste the `service_role` / secret key anywhere in this project.**

Until you do this, the site shows the built-in sample products and `admin.html` shows a "not connected" notice.

## 6. Deploy on GitHub Pages
1. Create a GitHub repository (e.g. `yarnbuddy`) and upload **all** files and folders from this project (keep the structure; `index.html` must be at the top level).
2. Repo → **Settings → Pages** → Source: *Deploy from a branch* → Branch `main`, folder `/ (root)` → Save.
3. After a minute the site is live at `https://YOUR-NAME.github.io/yarnbuddy/` and the dashboard at `https://YOUR-NAME.github.io/yarnbuddy/admin.html`.
4. In Supabase → **Authentication → URL Configuration**, set *Site URL* to your GitHub Pages address.

## 7. How the client uses the dashboard
1. Open `…/admin.html` and log in.
2. **＋ Add New Product** → type the name, click **Choose image from computer** (a preview appears), pick the category, enter the price in ₹, add a description, choose Available / Made to Order / Out of Stock → **Save Product**.
3. The product is on the public website immediately (open pages refresh by themselves, others on reload).
4. **Edit** changes any field or replaces the photo. **Delete** asks for confirmation first and also removes the photo.
5. The overview boxes show total, available, made-to-order and out-of-stock counts. Use search and the category filter to find products. **Log out** when finished on a shared computer.

Forgot password? Supabase → Authentication → Users → the user's `…` menu → *Send password recovery*, or set a new password.

## Notes
- Availability has three options: *Available*, *Made to Order* (kept from your original site) and *Out of Stock*. Out-of-stock items stay visible with a grey badge; the WhatsApp button changes to "Ask on WhatsApp".
- Categories are fixed to the seven listed in your brief. To add one later, add it to `CATEGORIES` in `js/admin.js`, `CATS` in `js/script.js`, and the `check` list in the SQL (`alter table public.products drop constraint products_category_check; …`).
- Photos are shrunk to max 1200 px in the browser before upload, so phone photos are fine.
- The WhatsApp number is `WA_NUMBER` at the top of `js/script.js` (unchanged from your original).
- Free Supabase projects pause after a week of no activity; opening the site/dashboard resumes them (restoring can take a minute).
