-- =====================================================================
-- YarnBuddy – Supabase setup script
-- Paste this whole file into: Supabase Dashboard → SQL Editor → New query → Run
-- It is safe to run more than once.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. PRODUCTS TABLE
-- ---------------------------------------------------------------------
create table if not exists public.products (
  id              uuid primary key default gen_random_uuid(),
  name            text not null check (char_length(btrim(name)) between 1 and 120),
  category        text not null check (category in (
                    'Crochet Bags','Crochet Toys','Crochet Bookmarks','Crochet Bouquets',
                    'Crochet Kits','Baby Shoes','Crochet Accessories')),
  price           numeric(10,2) not null check (price >= 0),
  description     text not null default '' check (char_length(description) <= 1000),
  availability    text not null default 'Available'
                    check (availability in ('Available','Made to Order','Out of Stock')),
  image_url       text,                       -- public URL (or a local path like images/products/x.webp)
  image_path      text,                       -- file path inside the storage bucket (used for clean-up)
  image_position  text not null default 'center',  -- CSS object-position used when cropping the photo
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists products_created_at_idx on public.products (created_at desc);
create index if not exists products_category_idx   on public.products (category);

-- Keep updated_at fresh on every edit
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists products_set_updated_at on public.products;
create trigger products_set_updated_at
  before update on public.products
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------
-- 2. ADMIN ALLOW-LIST
--    Only users listed here are admins. Merely having a Supabase account
--    is NOT enough to change products.
-- ---------------------------------------------------------------------
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- Helper used by every policy below.
-- SECURITY DEFINER lets it read public.admins even though the table itself is locked down.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------
-- 3. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.products enable row level security;
alter table public.admins   enable row level security;

-- Products: everyone (including visitors who are not logged in) can READ
drop policy if exists "Public can view products" on public.products;
create policy "Public can view products"
  on public.products for select
  to anon, authenticated
  using (true);

-- Products: only admins can ADD, EDIT or DELETE
drop policy if exists "Admins can insert products" on public.products;
create policy "Admins can insert products"
  on public.products for insert
  to authenticated
  with check (public.is_admin());

drop policy if exists "Admins can update products" on public.products;
create policy "Admins can update products"
  on public.products for update
  to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "Admins can delete products" on public.products;
create policy "Admins can delete products"
  on public.products for delete
  to authenticated
  using (public.is_admin());

-- Admins table: a logged-in user may only see their OWN row (so the dashboard can
-- check "am I an admin?"). Nobody can insert/update/delete from the website –
-- admins are added only here in the SQL Editor (see README).
drop policy if exists "Users can check their own admin row" on public.admins;
create policy "Users can check their own admin row"
  on public.admins for select
  to authenticated
  using (user_id = auth.uid());

-- Belt and braces: remove default write privileges for visitors
revoke insert, update, delete on public.products from anon;
revoke all on public.admins from anon;
revoke insert, update, delete on public.admins from authenticated;

-- ---------------------------------------------------------------------
-- 4. IMAGE STORAGE BUCKET  (public read, admin-only write)
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images', 'product-images', true,
  5242880,                                            -- 5 MB per file
  array['image/jpeg','image/png','image/webp','image/gif']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 5242880,
      allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif'];

-- Anyone can VIEW images through their public URL (bucket is public).
-- Only admins can upload, replace, list or delete files.
drop policy if exists "Admins can upload product images" on storage.objects;
create policy "Admins can upload product images"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admins can view product image files" on storage.objects;
create policy "Admins can view product image files"
  on storage.objects for select
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admins can update product images" on storage.objects;
create policy "Admins can update product images"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());

drop policy if exists "Admins can delete product images" on storage.objects;
create policy "Admins can delete product images"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

-- ---------------------------------------------------------------------
-- 5. LIVE UPDATES (lets the public site refresh itself when products change)
-- ---------------------------------------------------------------------
do $$
begin
  alter publication supabase_realtime add table public.products;
exception
  when duplicate_object then null;   -- already added
  when undefined_object then null;   -- realtime publication not present
end $$;

-- =====================================================================
-- NEXT STEP (after you create the client's login in Authentication → Users):
-- make that user an admin by running the line below with THEIR email:
--
--   insert into public.admins (user_id)
--   select id from auth.users where email = 'client@example.com'
--   on conflict do nothing;
--
-- =====================================================================
