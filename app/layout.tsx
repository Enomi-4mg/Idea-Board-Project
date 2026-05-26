import type { Metadata } from "next";
import Link from "next/link";
import { logoutAction } from "@/lib/auth-actions";
import { getCurrentUser } from "@/lib/supabase";
import "./globals.css";

export const metadata: Metadata = {
  title: "Idea Board Prototype",
  description: "Lightweight collection and organizing prototype"
};

const navItems = [
  { href: "/pool", label: "Inbox" },
  { href: "/pending", label: "Pending" },
  { href: "/items", label: "Items" },
  { href: "/tags", label: "Tags" },
  { href: "/projects", label: "Projects" },
  { href: "/bookmarklet", label: "Bookmarklet" },
  { href: "/backup", label: "Backup" }
];

export default async function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();

  return (
    <html lang="en">
      <body>
        <div className="min-h-screen md:flex">
          <aside className="border-b border-slate-200 bg-white md:min-h-screen md:w-64 md:border-b-0 md:border-r">
            <div className="sticky top-0 p-4">
              <Link href="/pool" className="block font-semibold text-slate-950">
                Idea Board
              </Link>
              <p className="mt-1 text-xs text-slate-500">Private personal app</p>
              <nav className="mt-4 grid gap-1 text-sm">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="rounded-md px-3 py-2 text-slate-700 hover:bg-slate-100"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              <Link
                href="/save"
                className="mt-4 block rounded-md bg-slate-950 px-3 py-2 text-center text-sm font-medium text-white hover:bg-slate-800"
              >
                Save Item
              </Link>
              <div className="mt-4 border-t border-slate-200 pt-4 text-sm">
                {user ? (
                  <div className="grid gap-2">
                    <p className="break-all text-xs text-slate-500">{user.email}</p>
                    <form action={logoutAction}>
                      <button className="w-full rounded-md border border-slate-300 px-3 py-2 text-left text-slate-700 hover:bg-slate-50">
                        Log out
                      </button>
                    </form>
                  </div>
                ) : (
                  <Link
                    href="/login"
                    className="block rounded-md border border-slate-300 px-3 py-2 text-slate-700 hover:bg-slate-50"
                  >
                    Log in
                  </Link>
                )}
              </div>
            </div>
          </aside>
          <main className="min-w-0 flex-1 px-4 py-6 md:px-8">{children}</main>
        </div>
      </body>
    </html>
  );
}
