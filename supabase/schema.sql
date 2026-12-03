-- Marketplace schema. Run this once in the Supabase SQL editor
-- (Dashboard -> SQL Editor -> New query -> paste -> Run).

-- ---------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------
create table if not exists public.listings (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  title       text not null check (char_length(title) between 1 and 120),
  description text not null default '' check (char_length(description) <= 5000),
  price       numeric(12, 2) not null check (price >= 0),
  email       text not null check (email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  category    text not null,
  location    text check (char_length(location) <= 120),
  image_url   text not null
);

create index if not exists listings_category_idx on public.listings (category);
create index if not exists listings_created_at_idx on public.listings (created_at desc);

create table if not exists public.messages (
  id           uuid primary key default gen_random_uuid(),
  created_at   timestamptz not null default now(),
  listing_id   uuid not null references public.listings (id) on delete cascade,
  buyer_name   text check (char_length(buyer_name) <= 120),
  buyer_email  text not null check (buyer_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  message      text not null check (char_length(message) between 1 and 5000)
);

create index if not exists messages_listing_id_idx on public.messages (listing_id);

-- ---------------------------------------------------------------
-- Row Level Security (no login: anonymous visitors use the anon key)
-- ---------------------------------------------------------------
alter table public.listings enable row level security;
alter table public.messages enable row level security;

drop policy if exists "Anyone can read listings" on public.listings;
create policy "Anyone can read listings"
  on public.listings for select to anon, authenticated using (true);

drop policy if exists "Anyone can create listings" on public.listings;
create policy "Anyone can create listings"
  on public.listings for insert to anon, authenticated with check (true);

-- Messages are write-only for visitors: buyers can send, nobody can read
-- them back through the public API. View them in the Supabase dashboard.
drop policy if exists "Anyone can send messages" on public.messages;
create policy "Anyone can send messages"
  on public.messages for insert to anon, authenticated with check (true);

-- ---------------------------------------------------------------
-- Storage bucket for listing photos (public read, anonymous upload)
-- ---------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('listing-images', 'listing-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Anyone can upload listing images" on storage.objects;
create policy "Anyone can upload listing images"
  on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'listing-images');

drop policy if exists "Anyone can view listing images" on storage.objects;
create policy "Anyone can view listing images"
  on storage.objects for select to anon, authenticated
  using (bucket_id = 'listing-images');

-- ---------------------------------------------------------------
-- Stripe Connect (same as supabase/migrations/002_stripe_connect.sql)
-- ---------------------------------------------------------------
-- Listings can be sold.
alter table public.listings add column if not exists sold boolean not null default false;
alter table public.listings add column if not exists sold_at timestamptz;

-- Visitors may only create unsold listings. Only the server (secret key) can mark one sold.
drop policy if exists "Anyone can create listings" on public.listings;
create policy "Anyone can create listings"
  on public.listings for insert to anon, authenticated
  with check (sold = false and sold_at is null);

-- Sellers who connected Stripe, identified by the email on their listings.
create table if not exists public.sellers (
  email              text primary key check (email = lower(email)),
  stripe_account_id  text not null unique,
  charges_enabled    boolean not null default false,
  payouts_enabled    boolean not null default false,
  details_submitted  boolean not null default false,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);

-- Paid orders, written by the Stripe webhook (and the success page as a fallback).
create table if not exists public.orders (
  id                      uuid primary key default gen_random_uuid(),
  created_at              timestamptz not null default now(),
  listing_id              uuid not null references public.listings (id) on delete restrict,
  stripe_account_id       text not null,
  stripe_session_id       text not null unique,
  stripe_payment_intent   text,
  amount_total            integer not null,          -- smallest currency unit (cents)
  application_fee_amount  integer not null default 0, -- platform fee, cents
  currency                text not null,
  buyer_email             text,
  status                  text not null default 'paid'
);

create index if not exists orders_listing_id_idx on public.orders (listing_id);

-- RLS on, with no policies: only the server, using the secret key, can read or write these.
alter table public.sellers enable row level security;
alter table public.orders enable row level security;
