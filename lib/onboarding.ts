import "server-only";
import { getStripe } from "@/lib/stripe";
import { getOrigin } from "@/lib/site-url";

/** A fresh Stripe-hosted onboarding link for a connected account. */
export async function createOnboardingLink(accountId: string): Promise<string> {
  const stripe = getStripe();
  if (!stripe) throw new Error("Stripe is not configured.");
  const origin = await getOrigin();
  const link = await stripe.accountLinks.create({
    account: accountId,
    type: "account_onboarding",
    refresh_url: `${origin}/sell/refresh?account=${encodeURIComponent(accountId)}`,
    return_url: `${origin}/sell/return?account=${encodeURIComponent(accountId)}`,
  });
  return link.url;
}
