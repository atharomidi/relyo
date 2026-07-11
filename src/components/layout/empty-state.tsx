import * as React from "react";

import { cn } from "@/lib/utils";

type EmptyStateProps = {
  title: string;
  description: string;
  cta?: React.ReactNode;
  className?: string;
};

function EmptyState({ title, description, cta, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/70 px-6 py-12 text-center",
        className,
      )}
    >
      <h2 className="font-display text-2xl font-semibold tracking-tight">{title}</h2>
      <p className="mt-3 max-w-md text-sm leading-6 text-muted-foreground">
        {description}
      </p>
      {cta ? <div className="mt-6">{cta}</div> : null}
    </div>
  );
}

export { EmptyState };
