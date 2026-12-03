// Registers this app's Stripe Connect webhook endpoint in the sandbox. Run once:
//   node --env-file=.env.local scripts/create-webhook.mjs https://YOUR-APP.vercel.app
// Then save the printed whsec_... value as STRIPE_WEBHOOK_SECRET (in .env.local and in Vercel).
import Stripe from "stripe";

const base = (process.argv[2] ?? process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/$/, "");
if (!/^https:\/\/.+/.test(base)) {
  console.error("Usage: node --env-file=.env.local scripts/create-webhook.mjs https://YOUR-APP.vercel.app");
  process.exit(1);
}
if (!process.env.STRIPE_SECRET_KEY) {
  console.error("STRIPE_SECRET_KEY is not set (did you pass --env-file=.env.local?)");
  process.exit(1);
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);

const endpoint = await stripe.webhookEndpoints.create({
  url: `${base}/api/stripe/webhook`,
  connect: true,
  enabled_events: ["checkout.session.completed", "account.updated"],
  description: "mini-marketplace",
});

console.log("Endpoint:", endpoint.id, endpoint.url);
console.log("Signing secret:", endpoint.secret);
