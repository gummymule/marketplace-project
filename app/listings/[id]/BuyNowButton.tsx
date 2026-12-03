"use client";

import { useActionState } from "react";
import { startCheckout, type CheckoutState } from "./checkout";

export function BuyNowButton({ listingId, label }: { listingId: string; label: string }) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(startCheckout, {});
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="listingId" value={listingId} />
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-md bg-green-600 px-4 py-2.5 font-semibold text-white hover:bg-green-700 disabled:opacity-60"
      >
        {pending ? "Opening checkout…" : label}
      </button>
      {state.error && (
        <p className="rounded-md bg-red-50 p-2 text-sm text-red-700" role="alert">
          {state.error}
        </p>
      )}
    </form>
  );
}
