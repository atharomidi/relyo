import Link from "next/link";
import type { ReactNode } from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

type AuthCardProps = {
  title: string;
  description: string;
  children: ReactNode;
  footer: {
    label: string;
    href: string;
    linkText: string;
  };
};

export function AuthCard({ title, description, children, footer }: AuthCardProps) {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden px-6 py-12">
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_20%_10%,rgba(44,74,110,0.14),transparent_28rem),radial-gradient(ellipse_at_90%_20%,rgba(90,106,124,0.08),transparent_22rem),linear-gradient(160deg,rgba(243,245,248,1),rgba(232,237,243,0.8))]" />
      <div className="absolute inset-0 -z-10 opacity-45 [background-image:radial-gradient(rgba(44,74,110,0.14)_1px,transparent_1px)] [background-size:18px_18px]" />

      <div className="w-full max-w-md">
        <Link
          href="/"
          className="mx-auto mb-8 block w-fit font-display text-3xl font-semibold tracking-tight text-foreground transition-colors hover:text-primary"
        >
          Relyo
        </Link>
        <Card className="border-border/80 bg-card/88 shadow-lg shadow-primary/5 backdrop-blur">
          <CardHeader className="text-center">
            <CardTitle className="text-3xl">{title}</CardTitle>
            <CardDescription className="text-base leading-6">
              {description}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {children}
            <p className="mt-6 text-center text-sm text-muted-foreground">
              {footer.label}{" "}
              <Link
                href={footer.href}
                className="font-semibold text-primary underline-offset-4 hover:underline"
              >
                {footer.linkText}
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
