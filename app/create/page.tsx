import type { Metadata } from "next";
import { CreateListingForm } from "./CreateListingForm";

export const metadata: Metadata = { title: "Create listing" };

export default function CreatePage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">
      <h1 className="mb-4 text-2xl font-bold">Item for sale</h1>
      <CreateListingForm />
    </main>
  );
}
