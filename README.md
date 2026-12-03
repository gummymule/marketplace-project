# Marketplace

A Facebook-style mini marketplace built with **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS 4**, **Supabase** (Postgres + Storage) and **Stripe Connect** (sandbox). No login is needed.

## Features

- **Create listing** (`/create`): upload a photo and enter a title, category, price, optional location, contact email and description. The photo goes to Supabase Storage and the listing is saved in the `listings` table. A live preview is shown next to the form.
- **Browse** (`/`): all listings, newest first, with category tabs (a sidebar on desktop, scrollable pills on mobile) and a **grid / list** view toggle. Sold items show a **Sold** badge.
- **Keyword search** (bonus): matches the title and description, and works together with the category filter.
- **Listing detail** (`/listings/[id]`): large photo, price, date, category, location, description and seller email.
- **Message Seller**: saves the buyer's name, email and message in the `messages` table through a Server Action.
- **Email the seller** (bonus): if `RESEND_API_KEY` is set, the seller also gets an email through [Resend], with reply-to set to the buyer.

### Payments (Stripe Connect, test mode)

- **Seller onboarding** (`/sell`, "Get paid" in the header): the seller enters the email they use on their listings and clicks **Connect with Stripe**. The app creates a connected account, saves its ID in the `sellers` table, and sends the seller to Stripe's hosted onboarding. When they come back to `/sell/return`, the account status is synced. The `account.updated` webhook keeps it in sync after that.
- **Buy Now**: listings whose seller email belongs to an onboarded seller (Stripe has enabled charges) show **Buy Now**. Listings from other sellers, sold listings, and items under $0.50 can't be bought.
- **Pay the seller**: Checkout runs as a **direct charge** on the seller's connected account, with a **10% application fee** for the platform (`PLATFORM_FEE_PERCENT` in `lib/stripe.ts`). The price is always re-read on the server.
- **Order confirmation**: the `checkout.session.completed` webhook (`/api/stripe/webhook`, signature-verified) saves the order in the `orders` table and marks the listing **Sold**. The success page (`/orders/success`) shows the order and runs the same idempotent step, in case the webhook arrives late. Events for unknown listings or accounts are ignored, because the sandbox is shared.

## Setup

### 1. Supabase

1. Create a project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste [`supabase/schema.sql`](supabase/schema.sql) and click **Run**. This creates:
   - the `listings` and `messages` tables, with Row Level Security turned on. Anonymous visitors can read and create listings. They can send messages but cannot read them back.
   - a public `listing-images` storage bucket (5 MB limit, images only) that anyone can upload to.
   - the Stripe tables: `sellers` and `orders` (server-only), and `sold` / `sold_at` on listings.

   If you already ran an older `schema.sql`, run [`supabase/migrations/002_stripe_connect.sql`](supabase/migrations/002_stripe_connect.sql) instead.
3. From **Project Settings → API Keys**, copy the **Project URL**, the **publishable key**, and a **secret key**.

### 2. Environment variables

```bash
cp .env.example .env.local
```

| Variable | Required | Description |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | yes | Supabase publishable key (`sb_publishable_…`), or the legacy key as `NEXT_PUBLIC_SUPABASE_ANON_KEY` |
| `SUPABASE_SECRET_KEY` | for payments | Supabase secret key (`sb_secret_…`, or the legacy key as `SUPABASE_SERVICE_ROLE_KEY`). Server-only. Used for sellers, orders and marking listings sold. |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | for payments | Stripe sandbox publishable key (`pk_test_…`) |
| `STRIPE_SECRET_KEY` | for payments | Stripe sandbox secret key (`sk_test_…`). Never commit it. |
| `STRIPE_WEBHOOK_SECRET` | for payments | `whsec_…` signing secret for the webhook (see below) |
| `NEXT_PUBLIC_SITE_URL` | no | Public URL used in Stripe redirect links. Defaults to the request's host. |
| `RESEND_API_KEY` | no | Turns on seller email notifications |
| `RESEND_FROM` | no | Sender address, on a domain verified in Resend. Defaults to `onboarding@resend.dev`, which only delivers to your own Resend account email. |

### 3. Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000. To receive webhooks locally, run the [Stripe CLI](https://docs.stripe.com/stripe-cli):

```bash
stripe listen --api-key "$STRIPE_SECRET_KEY" --forward-connect-to localhost:3000/api/stripe/webhook
```

Put the temporary `whsec_…` it prints in `.env.local` while it runs.

## Deploy to Vercel

1. Push this repo to GitHub (public). Check first that no key is in any committed file.
2. On [vercel.com/new](https://vercel.com/new), import the repo. The framework preset is detected as Next.js.
3. Add the environment variables above under **Settings → Environment Variables**, then deploy.
4. Register the webhook against the **production** URL (preview URLs are login-protected, so Stripe can't reach them):

   ```bash
   node --env-file=.env.local scripts/create-webhook.mjs https://YOUR-APP.vercel.app
   ```

   It prints a `whsec_…` secret once. Save it as `STRIPE_WEBHOOK_SECRET` in `.env.local` and in Vercel, then redeploy.

## Testing a purchase

1. Open `/sell`, enter a seller email and click **Connect with Stripe**. Finish onboarding with [Stripe's test data](https://docs.stripe.com/connect/testing): use the test phone number and verification code, the "use test document" options, and a test IBAN or bank account.
2. Create a listing with that same email (or use an existing one). It now shows **Buy Now**.
3. Pay with card `4242 4242 4242 4242`, any future expiry date, any CVC and any postcode.
4. You land on the success page. The order appears in **Table Editor → orders**, and the listing shows **Sold**.

## Project structure

```
app/
  page.tsx                       Home: category tabs, search, grid/list view
  create/                        Create-listing page and client form (uploads to Storage)
  listings/[id]/page.tsx         Listing detail page (Buy Now / Sold / Message Seller)
  listings/[id]/actions.ts       "Message Seller" server action (+ optional Resend email)
  listings/[id]/checkout.ts      "Buy Now" server action: Stripe Checkout direct charge
  sell/                          Connect with Stripe: onboarding, return and refresh-link routes
  orders/success/page.tsx        Order confirmation page
  api/stripe/webhook/route.ts    Stripe Connect webhook (checkout.session.completed, account.updated)
components/                      ListingCard / ListingRow, SetupNotice
lib/                             Supabase clients, Stripe helpers, order recording, categories
scripts/create-webhook.mjs       Registers the webhook endpoint in the Stripe sandbox
supabase/schema.sql              Tables, RLS policies and storage bucket
supabase/migrations/             Incremental changes (002: Stripe Connect)
```

Viewing messages and orders: in Supabase, open **Table Editor → messages** or **orders**.

[Resend]: https://resend.com
