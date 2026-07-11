"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  CheckCircle2,
  Home,
  LineChart,
  Settings,
} from "lucide-react";

import { cn } from "@/lib/utils";

type NavItem = {
  label: string;
  href: string;
  icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
};

const navItems: NavItem[] = [
  { label: "Dashboard", href: "/dashboard", icon: Home },
  { label: "Commitments", href: "/commitments", icon: CheckCircle2 },
  { label: "Review", href: "/review", icon: BarChart3 },
  { label: "Insights", href: "/insights", icon: LineChart },
  { label: "Settings", href: "/settings", icon: Settings },
];

type AppShellProps = {
  children: React.ReactNode;
  insightPanel?: React.ReactNode;
  className?: string;
};

function AppShell({ children, insightPanel, className }: AppShellProps) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-card focus:px-4 focus:py-2 focus:text-sm focus:shadow-md"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-border bg-background/80 px-5 py-6 backdrop-blur md:flex md:flex-col">
        <Link
          href="/"
          className="mb-10 inline-flex items-center gap-3 rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <span className="flex size-9 items-center justify-center rounded-lg border border-border bg-card font-display text-lg font-semibold text-primary">
            R
          </span>
          <span className="font-display text-xl font-semibold tracking-tight">
            Relyo
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="flex flex-1 flex-col gap-1">
          {navItems.map((item) => {
            const isActive =
              item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                  "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  isActive && "bg-accent text-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <header className="sticky top-0 z-40 border-b border-border bg-background/90 px-4 py-3 backdrop-blur md:hidden">
        <Link
          href="/"
          className="inline-flex items-center gap-2 rounded-md font-display text-lg font-semibold tracking-tight focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <span className="flex size-8 items-center justify-center rounded-lg border border-border bg-card text-primary">
            R
          </span>
          Relyo
        </Link>
      </header>

      <div className="md:pl-64">
        <div
          className={cn(
            "mx-auto grid w-full max-w-7xl gap-8 px-4 pb-28 pt-8 md:px-8 md:pb-12 lg:grid-cols-[minmax(0,48rem)_18rem] xl:grid-cols-[minmax(0,52rem)_20rem]",
            !insightPanel && "lg:block lg:max-w-3xl",
            className,
          )}
        >
          <main id="main-content" className="min-w-0">
            {children}
          </main>
          {insightPanel ? (
            <aside
              aria-label="Insights"
              className="hidden border-l border-border pl-8 lg:block"
            >
              <div className="sticky top-8">{insightPanel}</div>
            </aside>
          ) : null}
        </div>
      </div>

      <nav
        aria-label="Primary navigation"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 px-2 pb-[calc(env(safe-area-inset-bottom)+0.5rem)] pt-2 backdrop-blur md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-5 gap-1">
          {navItems.map((item) => {
            const isActive =
              item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href);
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex flex-col items-center gap-1 rounded-lg px-2 py-2 text-[0.7rem] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                  "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                  isActive && "bg-accent text-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export { AppShell };
