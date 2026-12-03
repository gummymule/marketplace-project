"use client";

import { useActionState, useState } from "react";
import { sendMessage, type MessageState } from "./actions";

const inputClass =
  "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200";

export function MessageSellerForm({ listingId }: { listingId: string }) {
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<MessageState, FormData>(sendMessage, { status: "idle" });

  if (state.status === "success") {
    return (
      <div className="rounded-md bg-green-50 p-4 text-sm text-green-800" role="status">
        <p className="font-semibold">Message sent!</p>
        <p>
          The seller will reply to your email.
          {state.emailed ? " We also emailed them a copy." : ""}
        </p>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-md bg-blue-600 px-4 py-2.5 font-semibold text-white hover:bg-blue-700"
      >
        Message Seller
      </button>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      <h3 className="font-semibold">Message Seller</h3>
      <input type="hidden" name="listingId" value={listingId} />
      <input className={inputClass} name="name" placeholder="Your name (optional)" maxLength={120} />
      <input className={inputClass} name="email" type="email" placeholder="Your email *" required />
      <textarea
        className={`${inputClass} min-h-24`}
        name="message"
        defaultValue="Hi, is this still available?"
        maxLength={5000}
        required
      />
      {state.status === "error" && (
        <p className="rounded-md bg-red-50 p-2 text-sm text-red-700" role="alert">
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-blue-600 px-4 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
      >
        {pending ? "Sending…" : "Send"}
      </button>
    </form>
  );
}
