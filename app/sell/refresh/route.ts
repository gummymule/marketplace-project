import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { createOnboardingLink } from "@/lib/onboarding";

// Stripe sends the seller here when an onboarding link expired or was reused:
// make a fresh link and send them back.
export async function GET(request: Request) {
  const accountId = new URL(request.url).searchParams.get("account") ?? "";
  const admin = getSupabaseAdmin();
  if (!admin || !/^acct_[A-Za-z0-9]+$/.test(accountId)) {
    return Response.redirect(new URL("/sell", request.url), 303);
  }
  const { data: seller } = await admin
    .from("sellers")
    .select("email")
    .eq("stripe_account_id", accountId)
    .maybeSingle();
  if (!seller) return Response.redirect(new URL("/sell", request.url), 303);

  try {
    return Response.redirect(await createOnboardingLink(accountId), 303);
  } catch (err) {
    console.error("Refreshing onboarding link failed", err);
    return Response.redirect(new URL("/sell", request.url), 303);
  }
}
