-- Test 4: Stripe Connect. Run this once in the Supabase SQL editor,
-- after schema.sql (it is safe to run more than once).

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
