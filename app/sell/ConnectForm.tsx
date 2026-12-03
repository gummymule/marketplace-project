"use client";

import { useActionState } from "react";
import Link from "next/link";
import { connectWithStripe, type ConnectState } from "./actions";

export function ConnectForm() {
  const [state, action, pending] = useActionState<ConnectState, FormData>(connectWithStripe, { status: "idle" });

  if (state.status === "connected") {
    return (
      <div className="rounded-md bg-green-50 p-4 text-sm text-green-800" role="status">
        <p className="font-semibold">{state.email} is already connected to Stripe.</p>
        <p className="mt-1">Every listing with this email shows a Buy Now button.</p>
        <Link href="/create" className="mt-3 inline-block font-semibold text-blue-700 hover:underline">
          Create a listing →
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="block">
        <span className="mb-1 block text-sm font-medium">Seller email</span>
        <input
          name="email"
          type="email"
          required
          placeholder="The email you use on your listings"
          className="w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-200"
        />
      </label>
      {state.status === "error" && (
        <p className="rounded-md bg-red-50 p-3 text-sm text-red-700" role="alert">
          {state.message}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md bg-[#635bff] px-4 py-2.5 font-semibold text-white hover:bg-[#5249e0] disabled:opacity-60"
      >
        {pending ? "Redirecting to Stripe…" : "Connect with Stripe"}
      </button>
    </form>
  );
}
