"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV_ITEMS = [
  { href: "/settings/account", label: "Account" },
  { href: "/settings/media", label: "Media Library" },
  { href: "/settings/permissions", label: "Permissions & Rules" },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <main className="min-h-screen bg-[#faf6ec] p-6 sm:p-8">
      <div className="mx-auto max-w-2xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/journal"
            className="text-xs font-medium uppercase tracking-[0.1em] text-[#8a7a63] hover:text-[#3d2f1f]"
          >
            ← Back to journal
          </Link>

          <nav className="flex flex-wrap gap-2" aria-label="Settings sections">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "bg-[#3d2f1f] text-[#f0e6d2]"
                      : "bg-[#3d2f1f]/10 text-[#3d2f1f] hover:bg-[#3d2f1f]/20"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        {children}
      </div>
    </main>
  );
}
