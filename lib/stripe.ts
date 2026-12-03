import "server-only";
import Stripe from "stripe";

/** Percentage of each sale the marketplace keeps. */
export const PLATFORM_FEE_PERCENT = 10;
/** Listings are priced in USD. Stripe's minimum charge is $0.50. */
export const CURRENCY = "usd";
export const MIN_CHARGE_CENTS = 50;

let stripe: Stripe | null = null;

/** Lazily created so builds don't fail when the key is absent. Null if not configured. */
export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) return null;
  stripe ??= new Stripe(key, { appInfo: { name: "mini-marketplace" } });
  return stripe;
}

export function toCents(price: number): number {
  return Math.round(Number(price) * 100);
}

export function platformFee(amountCents: number): number {
  return Math.round((amountCents * PLATFORM_FEE_PERCENT) / 100);
}

/** A seller can take payments once Stripe has enabled charges on their account. */
export function canAcceptPayments(account: Stripe.Account): boolean {
  return Boolean(account.charges_enabled);
}
