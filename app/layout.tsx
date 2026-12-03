import type { Metadata } from "next";
import Link from "next/link";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Marketplace", template: "%s · Marketplace" },
  description: "Buy and sell things in your community.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-zinc-100 text-zinc-900">
        <header className="sticky top-0 z-20 border-b border-zinc-200 bg-white">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-4">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg">
              <span className="grid h-8 w-8 place-items-center rounded-full bg-blue-600 text-white">
                M
              </span>
              Marketplace
            </Link>
            <nav className="flex items-center gap-2">
              <Link
                href="/sell"
                className="rounded-md px-3 py-2 text-sm font-semibold text-zinc-700 hover:bg-zinc-100"
              >
                Get paid
              </Link>
              <Link
                href="/create"
                className="rounded-md bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                + Create new listing
              </Link>
            </nav>
          </div>
        </header>
        <div className="flex flex-1 flex-col">{children}</div>
        <footer className="border-t border-zinc-200 bg-white py-4 text-center text-xs text-zinc-500">
          Built with Next.js and Supabase
        </footer>
      </body>
    </html>
  );
}
