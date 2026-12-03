"use server";

import { getSupabase } from "@/lib/supabase";

export type MessageState = { status: "idle" | "success" | "error"; message?: string; emailed?: boolean };

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function sendMessage(_prev: MessageState, formData: FormData): Promise<MessageState> {
  const listingId = String(formData.get("listingId") ?? "");
  const buyerName = String(formData.get("name") ?? "").trim().slice(0, 120);
  const buyerEmail = String(formData.get("email") ?? "").trim();
  const message = String(formData.get("message") ?? "").trim();

  if (!UUID_RE.test(listingId)) return { status: "error", message: "Unknown listing." };
  if (!EMAIL_RE.test(buyerEmail)) return { status: "error", message: "Please enter a valid email address." };
  if (!message) return { status: "error", message: "Please write a message." };
  if (message.length > 5000) return { status: "error", message: "Message is too long (max 5000 characters)." };

  const supabase = getSupabase();
  if (!supabase) return { status: "error", message: "Supabase is not configured." };

  const { data: listing, error: listingError } = await supabase
    .from("listings")
    .select("id, title, email")
    .eq("id", listingId)
    .maybeSingle();
  if (listingError || !listing) return { status: "error", message: "Listing not found." };

  const { error } = await supabase.from("messages").insert({
    listing_id: listingId,
    buyer_name: buyerName || null,
    buyer_email: buyerEmail,
    message,
  });
  if (error) return { status: "error", message: `Could not send message: ${error.message}` };

  const emailed = await notifySeller({
    to: listing.email,
    listingTitle: listing.title,
    buyerName,
    buyerEmail,
    message,
  });

  return { status: "success", emailed };
}

/** Bonus: email the seller through Resend when RESEND_API_KEY is set. Never fails the request. */
async function notifySeller(args: {
  to: string;
  listingTitle: string;
  buyerName: string;
  buyerEmail: string;
  message: string;
}): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return false;
  const from = process.env.RESEND_FROM || "Marketplace <onboarding@resend.dev>";
  const who = args.buyerName ? `${args.buyerName} (${args.buyerEmail})` : args.buyerEmail;
  const esc = (s: string) =>
    s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: [args.to],
        reply_to: args.buyerEmail,
        subject: `New message about "${args.listingTitle}"`,
        text: `${who} sent you a message about "${args.listingTitle}":\n\n${args.message}\n\nReply to this email to answer them.`,
        html: `<p><strong>${esc(who)}</strong> sent you a message about <strong>${esc(args.listingTitle)}</strong>:</p><blockquote style="white-space:pre-wrap">${esc(args.message)}</blockquote><p>Reply to this email to answer them.</p>`,
      }),
    });
    if (!res.ok) console.error("Resend error", res.status, await res.text());
    return res.ok;
  } catch (err) {
    console.error("Resend request failed", err);
    return false;
  }
}
