import { Badge } from "@/components/ui/badge";
import { Clock } from "lucide-react";
import { getSLAStatus, getSLABadgeVariant } from "@/lib/sla-utils";
import { CaseSeverity } from "@prisma/client";

interface SLABadgeProps {
  createdAt: Date | string;
  severity?: CaseSeverity | null;
  referredAt?: Date | string | null;
  resolvedAt?: Date | string | null;
}

export function SLABadge({ createdAt, severity, referredAt, resolvedAt }: SLABadgeProps) {
  const slaStatus = getSLAStatus(createdAt, severity, referredAt, resolvedAt);

  // Don't show badge for cases without SLA
  if (!slaStatus.hasDeadline) {
    return null;
  }

  return (
    <Badge variant={getSLABadgeVariant(slaStatus.status)} className="gap-1">
      <Clock className="h-3 w-3" />
      {slaStatus.label}
    </Badge>
  );
}
