import "server-only";
import type Stripe from "stripe";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

/** Copy a connected account's status into `sellers`. Unknown accounts are ignored. */
export async function syncSellerAccount(account: Stripe.Account): Promise<boolean> {
  const admin = getSupabaseAdmin();
  if (!admin) return false;
  const { data, error } = await admin
    .from("sellers")
    .update({
      charges_enabled: Boolean(account.charges_enabled),
      payouts_enabled: Boolean(account.payouts_enabled),
      details_submitted: Boolean(account.details_submitted),
      updated_at: new Date().toISOString(),
    })
    .eq("stripe_account_id", account.id)
    .select("email");
  if (error) throw new Error(`Updating seller failed: ${error.message}`);
  return (data?.length ?? 0) > 0;
}

export type RecordResult =
  | { ok: true; listingId: string; alreadyRecorded: boolean }
  | { ok: false; reason: "not_ours" | "not_paid" | "not_configured" };

/**
 * Record a completed Checkout Session as an order and mark the listing sold.
 * Idempotent: safe to call from both the webhook and the success page.
 * Sessions for listings or accounts this app doesn't know about are ignored
 * (the Stripe sandbox is shared with other marketplaces).
 */
export async function recordPaidCheckout(
  session: Stripe.Checkout.Session,
  accountId: string,
): Promise<RecordResult> {
  const admin = getSupabaseAdmin();
  if (!admin) return { ok: false, reason: "not_configured" };
  if (session.payment_status !== "paid") return { ok: false, reason: "not_paid" };

  const listingId = session.metadata?.listing_id;
  if (!listingId || session.metadata?.app !== "mini-marketplace") return { ok: false, reason: "not_ours" };

  // The listing must exist here and belong to the seller whose account was charged.
  const { data: listing } = await admin
    .from("listings")
    .select("id, email")
    .eq("id", listingId)
    .maybeSingle();
  if (!listing) return { ok: false, reason: "not_ours" };
  const { data: seller } = await admin
    .from("sellers")
    .select("stripe_account_id")
    .eq("email", String(listing.email).toLowerCase())
    .maybeSingle();
  if (!seller || seller.stripe_account_id !== accountId) return { ok: false, reason: "not_ours" };

  const paymentIntent =
    typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null);

  const { data: inserted, error } = await admin
    .from("orders")
    .upsert(
      {
        listing_id: listingId,
        stripe_account_id: accountId,
        stripe_session_id: session.id,
        stripe_payment_intent: paymentIntent,
        amount_total: session.amount_total ?? 0,
        application_fee_amount: Number(session.metadata?.platform_fee ?? 0),
        currency: session.currency ?? "usd",
        buyer_email: session.customer_details?.email ?? null,
        status: "paid",
      },
      { onConflict: "stripe_session_id", ignoreDuplicates: true },
    )
    .select("id");
  if (error) throw new Error(`Saving order failed: ${error.message}`);

  const { error: soldError } = await admin
    .from("listings")
    .update({ sold: true, sold_at: new Date().toISOString() })
    .eq("id", listingId)
    .eq("sold", false);
  if (soldError) throw new Error(`Marking listing sold failed: ${soldError.message}`);

  return { ok: true, listingId, alreadyRecorded: (inserted?.length ?? 0) === 0 };
}
