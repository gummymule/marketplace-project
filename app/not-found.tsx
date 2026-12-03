import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">Listing not found</h1>
      <p className="mt-2 text-zinc-600">It may have been removed, or the link is wrong.</p>
      <Link href="/" className="mt-6 inline-block text-blue-600 hover:underline">
        Back to Marketplace
      </Link>
    </main>
  );
}
