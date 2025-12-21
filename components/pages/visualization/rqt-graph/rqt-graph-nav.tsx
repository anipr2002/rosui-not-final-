"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

interface NavItem {
  title: string;
  href: string;
  badge?: string;
}

const navItems: NavItem[] = [
  { title: "Graph", href: "/visualization/rqt-graph" },
  { title: "Settings", href: "/visualization/rqt-graph/settings" },
];

export function RqtGraphNav() {
  const pathname = usePathname();
  return (
    <nav className="border-b border-border bg-background">
      <div className="flex h-14 items-center px-4">
        <div className="flex gap-6">
          {navItems.map((item) => {
            // Exact match for Graph (base route), prefix match for Settings
            const isActive =
              item.href === "/visualization/rqt-graph"
                ? pathname === item.href
                : pathname?.startsWith(item.href);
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
                {item.badge && (
                  <span className="rounded-full border px-2 py-0.5 text-xs text-muted-foreground">
                    {item.badge}
                  </span>
                )}
                {isActive && (
                  <span className="absolute -bottom-[14px] left-0 right-0 h-0.5 bg-foreground" />
                )}
              </Link>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
