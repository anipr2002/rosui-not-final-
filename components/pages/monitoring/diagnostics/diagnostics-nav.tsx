"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

interface NavItem {
  title: string;
  href: string;
}

const navItems: NavItem[] = [
  {
    title: "Overview",
    href: "/monitoring/diagnostics",
  },
  {
    title: "Hardware",
    href: "/monitoring/diagnostics/hardware",
  },
  {
    title: "Network",
    href: "/monitoring/diagnostics/network",
  },
  {
    title: "Settings",
    href: "/monitoring/diagnostics/settings",
  },
];

export function DiagnosticsNav() {
  const pathname = usePathname();

  return (
    <nav className="border-b border-border bg-background">
      <div className="flex h-14 items-center px-4">
        <div className="flex gap-6">
          {navItems.map((item) => {
            // Check if active - handle exact match for Overview, prefix match for others
            const isActive =
              item.href === "/monitoring/diagnostics"
                ? pathname === "/monitoring/diagnostics"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative flex items-center gap-2 text-sm font-medium transition-colors hover:text-foreground",
                  isActive ? "text-foreground" : "text-muted-foreground"
                )}
              >
                {item.title}
                {isActive && (
                  <span className="absolute -bottom-[17px] left-0 right-0 h-0.5 bg-foreground" />
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
