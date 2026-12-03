# Marketplace

A Facebook-style mini marketplace built with **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS 4** and **Supabase** (Postgres + Storage). No login is needed.

## Features

- **Create listing** (`/create`): upload a photo and enter a title, category, price, optional location, contact email and description. The photo goes to Supabase Storage and the listing is saved in the `listings` table. A live preview is shown next to the form.
- **Browse** (`/`): all listings, newest first, with category tabs (a sidebar on desktop, scrollable pills on mobile) and a **grid / list** view toggle.
- **Keyword search** (bonus): matches the title and description, and works together with the category filter.
- **Listing detail** (`/listings/[id]`): large photo, price, date, category, location, description and seller email.
- **Message Seller**: saves the buyer's name, email and message in the `messages` table through a Server Action.
- **Email the seller** (bonus): if `RESEND_API_KEY` is set, the seller also gets an email through [Resend], with reply-to set to the buyer.

## Setup

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. This creates:
   - the `listings` and `messages` tables, with Row Level Security turned on. Anonymous visitors can read and create listings. They can send messages but cannot read them back.
   - a public `listing-images` storage bucket (5 MB limit, images only) that anyone can upload to.
3. Copy the **Project URL** and the **publishable key** from **Project Settings → API**.

### 2. Environment variables

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | Supabase publishable key (`sb_publishable_…`), or the legacy key as `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| `RESEND_API_KEY` | no | Turns on seller email notifications |
| `RESEND_FROM` | no | Sender address, on a domain verified in Resend. Defaults to `onboarding@resend.dev`, which only delivers to your own Resend account email. |

### 3. Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Deploy to Vercel

1. Push this repo to GitHub (public).
2. On [vercel.com/new](https://vercel.com/new), import the repo. The framework preset is detected as Next.js.
3. Add the environment variables above under **Settings → Environment Variables**, then deploy.

## Project structure

```
app/
  page.tsx                     Home: category tabs, search, grid/list view
  create/                      Create-listing page and client form (uploads to Storage)
  listings/[id]/page.tsx       Listing detail page
  listings/[id]/actions.ts     "Message Seller" server action (+ optional Resend email)
  listings/[id]/MessageSellerForm.tsx
components/                    ListingCard / ListingRow, SetupNotice
lib/                           Supabase client, categories, formatting helpers
supabase/schema.sql            Tables, RLS policies and storage bucket
```

Viewing messages: in Supabase, open **Table Editor → messages**.

[Resend]: https://resend.com
