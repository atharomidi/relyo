import type { OccurrenceStatus } from "@/types/database";
import { OCCURRENCE_STATUS_LABELS } from "@/types/database";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const statusClasses: Record<OccurrenceStatus, string> = {
  scheduled: "border-border bg-card text-muted-foreground",
  ready: "border-primary/30 bg-primary/10 text-primary",
  started: "border-primary/30 bg-primary/10 text-primary",
  paused: "border-border bg-secondary text-muted-foreground",
  completed: "border-primary/30 bg-primary text-primary-foreground",
  minimum_completed: "border-primary/30 bg-primary/15 text-primary",
  partially_completed: "border-primary/30 bg-primary/10 text-primary",
  rescheduled: "border-border bg-secondary text-foreground",
  skipped: "border-border bg-muted text-muted-foreground",
  abandoned: "border-destructive/30 bg-destructive/10 text-destructive",
  missed: "border-destructive/30 bg-destructive/10 text-destructive",
};

type OccurrenceStatusBadgeProps = {
  status: OccurrenceStatus;
  className?: string;
};

function OccurrenceStatusBadge({
  status,
  className,
}: OccurrenceStatusBadgeProps) {
  return (
    <Badge
      variant="outline"
      className={cn("gap-1.5", statusClasses[status], className)}
      aria-label={`Occurrence status: ${OCCURRENCE_STATUS_LABELS[status]}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current" />
      {OCCURRENCE_STATUS_LABELS[status]}
    </Badge>
  );
}

export { OccurrenceStatusBadge };
