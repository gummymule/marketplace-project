import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import { recordPaidCheckout, syncSellerAccount } from "@/lib/payments";

// Stripe Connect webhook. Registered with `connect: true`, so events for direct
// charges arrive from the seller's connected account (event.account).
export async function POST(request: Request) {
  const stripe = getStripe();
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!stripe || !secret) {
    return new Response("Stripe webhook is not configured", { status: 500 });
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) return new Response("Missing Stripe-Signature header", { status: 400 });

  let event: Stripe.Event;
  try {
    // Signature verification needs the raw, unparsed body.
    event = stripe.webhooks.constructEvent(await request.text(), signature, secret);
  } catch (err) {
    const message = err instanceof Error ? err.message : "invalid payload";
    return new Response(`Webhook signature verification failed: ${message}`, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        // Card payments are paid immediately. Async methods would need
        // checkout.session.async_payment_succeeded, which Checkout here doesn't offer.
        if (event.account) await recordPaidCheckout(event.data.object, event.account);
        break;
      }
      case "account.updated": {
        await syncSellerAccount(event.data.object);
        break;
      }
      default:
        // Other events (and events from other marketplaces sharing the sandbox) are ignored.
        break;
    }
  } catch (err) {
    console.error(`Webhook ${event.type} (${event.id}) failed`, err);
    // 500 makes Stripe retry later.
    return new Response("Webhook handler failed", { status: 500 });
  }

  return Response.json({ received: true });
}
