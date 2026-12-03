"use server";

import { redirect } from "next/navigation";
import { CURRENCY, getStripe, MIN_CHARGE_CENTS, platformFee, toCents } from "@/lib/stripe";
import { getSellerByEmail, getSupabaseAdmin } from "@/lib/supabase-admin";
import { getOrigin } from "@/lib/site-url";

export type CheckoutState = { error?: string };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** "Buy Now": open Stripe Checkout as a direct charge on the seller's connected account. */
export async function startCheckout(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const listingId = String(formData.get("listingId") ?? "");
  if (!UUID_RE.test(listingId)) return { error: "Unknown listing." };

  const stripe = getStripe();
  const admin = getSupabaseAdmin();
  if (!stripe || !admin) return { error: "Payments are not configured on this site yet." };

  // Re-read everything on the server: never trust the price or seller from the browser.
  const { data: listing } = await admin
    .from("listings")
    .select("id, title, description, price, email, image_url, sold")
    .eq("id", listingId)
    .maybeSingle();
  if (!listing) return { error: "Listing not found." };
  if (listing.sold) return { error: "Sorry, this item has already been sold." };

  const seller = await getSellerByEmail(listing.email);
  if (!seller?.charges_enabled) return { error: "This seller can't accept payments yet." };

  const amount = toCents(listing.price);
  if (amount < MIN_CHARGE_CENTS) return { error: "Items under $0.50 can't be bought online." };
  const fee = platformFee(amount);

  const origin = await getOrigin();
  let url: string | null;
  try {
    const session = await stripe.checkout.sessions.create(
      {
        mode: "payment",
        line_items: [
          {
            quantity: 1,
            price_data: {
              currency: CURRENCY,
              unit_amount: amount,
              product_data: {
                name: listing.title,
                ...(listing.description ? { description: listing.description.slice(0, 500) } : {}),
                images: [listing.image_url],
              },
            },
          },
        ],
        payment_intent_data: {
          application_fee_amount: fee,
          metadata: { app: "mini-marketplace", listing_id: listing.id },
        },
        metadata: { app: "mini-marketplace", listing_id: listing.id, platform_fee: String(fee) },
        // Checkout's minimum lifetime; keeps abandoned sessions from lingering.
        expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
        success_url: `${origin}/orders/success?session_id={CHECKOUT_SESSION_ID}&account=${seller.stripe_account_id}`,
        cancel_url: `${origin}/listings/${listing.id}`,
      },
      // Direct charge: the payment is created on the seller's connected account.
      { stripeContext: seller.stripe_account_id },
    );
    url = session.url;
  } catch (err) {
    console.error("Creating Checkout Session failed", err);
    return { error: err instanceof Error ? err.message : "Could not start checkout." };
  }
  if (!url) return { error: "Could not start checkout." };
  redirect(url);
}
