-- Unfiltered Beauty booking app: database setup.
-- Run this ONCE in Supabase: open your project, click "SQL Editor", paste everything, press Run.
--
-- BEFORE YOU RUN IT: change HER-EMAIL@EXAMPLE.COM (one place, in is_owner below) to the email
-- she will sign in with. Only that email can see and change appointments.

-- ---------- tables ----------
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  customer_name text not null check (char_length(customer_name) between 1 and 80),
  phone text not null check (char_length(phone) between 7 and 30),
  service text not null check (char_length(service) between 1 and 40),
  people int not null default 1 check (people between 1 and 6),
  cateye boolean not null default false,
  is_special boolean not null default false,
  total int check (total is null or total between 0 and 5000),
  date date not null,
  slot text not null check (slot ~ '^[0-2][0-9]:[0-5][0-9]$'),
  notes text check (notes is null or char_length(notes) <= 300),
  status text not null default 'pending' check (status in ('pending','confirmed','done','cancelled')),
  fee_paid boolean not null default false
);

-- One appointment per date and time (cancelled ones free the slot again).
create unique index if not exists one_booking_per_slot
  on public.bookings (date, slot) where status <> 'cancelled';

create table if not exists public.settings (
  id int primary key default 1 check (id = 1),
  open_days int[] not null default '{1,2,3,4,5,6}',
  hours_text text not null default 'Mon to Sat, 09:00 to 19:00',
  slots text[] not null default '{09:00,10:00,11:00,12:00,13:00,14:00,15:00,16:00,17:00,18:00}',
  days_off date[] not null default '{}',
  special_on boolean not null default false
);
insert into public.settings (id) values (1) on conflict (id) do nothing;

-- ---------- who is the owner ----------
create or replace function public.is_owner() returns boolean
language sql stable as $$
  select lower(coalesce(auth.jwt() ->> 'email', '')) = lower('nataliatulela923@gmail.com')
$$;

-- ---------- security rules ----------
alter table public.bookings enable row level security;
alter table public.settings enable row level security;

drop policy if exists "anyone can request a booking" on public.bookings;
create policy "anyone can request a booking" on public.bookings
  for insert to anon, authenticated
  with check (status = 'pending' and fee_paid = false and date >= current_date - 1);

drop policy if exists "owner manages bookings" on public.bookings;
create policy "owner manages bookings" on public.bookings
  for all to authenticated using (public.is_owner()) with check (public.is_owner());

drop policy if exists "anyone can read settings" on public.settings;
create policy "anyone can read settings" on public.settings
  for select to anon, authenticated using (true);

drop policy if exists "owner changes settings" on public.settings;
create policy "owner changes settings" on public.settings
  for all to authenticated using (public.is_owner()) with check (public.is_owner());

grant insert on public.bookings to anon;
grant select, insert, update, delete on public.bookings to authenticated;
grant select on public.settings to anon, authenticated;
grant insert, update on public.settings to authenticated;

-- Customers cannot read bookings. This function only tells the booking form which times are
-- already taken on a date, without showing any names or phone numbers.
create or replace function public.taken_slots(d date) returns setof text
language sql security definer set search_path = public as $$
  select slot from public.bookings where date = d and status <> 'cancelled'
$$;
grant execute on function public.taken_slots(date) to anon, authenticated;
