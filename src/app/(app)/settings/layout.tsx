"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

const NAV_ITEMS = [
  { href: "/settings/account", label: "Account" },
  { href: "/settings/media", label: "Media Library" },
  { href: "/settings/permissions", label: "Permissions & Rules" },
];

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <main className="scroll-stage flex min-h-screen items-start justify-center px-4 py-8 sm:py-12">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: "easeOut" }}
        className="w-full max-w-2xl rounded-2xl border border-[#8c6742]/35 bg-gradient-to-b from-[#f8eed6] to-[#efe0bd] p-6 shadow-2xl sm:p-8"
      >
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#3d2f1f]/10 pb-4">
          <Link
            href="/journal"
            className="text-xs font-medium uppercase tracking-[0.12em] text-[#7a6045] transition-colors hover:text-[#3d2f1f]"
          >
            ← Back to journal
          </Link>

          <nav className="flex flex-wrap gap-1.5" aria-label="Settings sections">
            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? "text-[#f0e6d2]"
                      : "bg-[#3d2f1f]/8 text-[#3d2f1f] hover:bg-[#3d2f1f]/15"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="settings-tab-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-full bg-[#3d2f1f]"
                    />
                  )}
                  <span className="relative z-10">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {children}
      </motion.div>
    </main>
  );
}
