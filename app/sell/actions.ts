"use server";

import { redirect } from "next/navigation";
import { getStripe } from "@/lib/stripe";
import { getSellerByEmail, getSupabaseAdmin } from "@/lib/supabase-admin";
import { createOnboardingLink } from "@/lib/onboarding";

export type ConnectState =
  | { status: "idle" }
  | { status: "error"; message: string }
  | { status: "connected"; email: string };

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/**
 * "Connect with Stripe": create (or resume) the seller's connected account and
 * send them to Stripe's hosted onboarding. No login: the seller is identified
 * by the email on their listings.
 */
export async function connectWithStripe(_prev: ConnectState, formData: FormData): Promise<ConnectState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) return { status: "error", message: "Please enter a valid email address." };

  const stripe = getStripe();
  const admin = getSupabaseAdmin();
  if (!stripe || !admin) return { status: "error", message: "Payments are not configured on this site yet." };

  let accountId: string;
  try {
    const existing = await getSellerByEmail(email);
    if (existing) {
      accountId = existing.stripe_account_id;
      const account = await stripe.accounts.retrieve(accountId);
      if (account.charges_enabled) {
        await admin
          .from("sellers")
          .update({ charges_enabled: true, payouts_enabled: account.payouts_enabled, details_submitted: true, updated_at: new Date().toISOString() })
          .eq("email", email);
        return { status: "connected", email };
      }
    } else {
      // Direct charges: the seller's own Stripe account (full dashboard) pays Stripe's fees,
      // and the marketplace takes an application fee on each sale.
      const account = await stripe.accounts.create({
        email,
        controller: {
          stripe_dashboard: { type: "full" },
          fees: { payer: "account" },
          losses: { payments: "stripe" },
        },
        capabilities: { card_payments: { requested: true }, transfers: { requested: true } },
        metadata: { app: "mini-marketplace", seller_email: email },
      });
      accountId = account.id;
      const { error } = await admin.from("sellers").insert({ email, stripe_account_id: accountId });
      if (error) throw new Error(`Saving seller failed: ${error.message}`);
    }
  } catch (err) {
    console.error("connectWithStripe failed", err);
    return { status: "error", message: err instanceof Error ? err.message : "Could not reach Stripe." };
  }

  const url = await createOnboardingLink(accountId);
  redirect(url);
}

