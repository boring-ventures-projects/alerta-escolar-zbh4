/**
 * SLA (Service Level Agreement) Utilities
 *
 * Handles SLA calculations and status for cases
 */

import { CaseSeverity } from "@prisma/client";

export interface SLAStatus {
  hasDeadline: boolean;
  deadline?: Date;
  hoursRemaining?: number;
  isOverdue: boolean;
  isApproachingDeadline: boolean;
  status: "ok" | "warning" | "critical" | "overdue";
  label: string;
  color: string;
}

/**
 * Calculate SLA deadline based on case severity
 * Severe cases have 24-hour SLA
 */
export function calculateSLADeadline(
  createdAt: Date | string,
  severity?: CaseSeverity | null,
  referredAt?: Date | string | null
): Date | null {
  if (severity !== "SEVERE") {
    return null; // Only severe cases have SLA
  }

  const startDate = referredAt ? new Date(referredAt) : new Date(createdAt);
  const deadline = new Date(startDate);
  deadline.setHours(deadline.getHours() + 24); // 24-hour SLA for severe cases

  return deadline;
}

/**
 * Get SLA status for a case
 */
export function getSLAStatus(
  createdAt: Date | string,
  severity?: CaseSeverity | null,
  referredAt?: Date | string | null,
  resolvedAt?: Date | string | null
): SLAStatus {
  const deadline = calculateSLADeadline(createdAt, severity, referredAt);

  // No SLA for non-severe cases
  if (!deadline) {
    return {
      hasDeadline: false,
      isOverdue: false,
      isApproachingDeadline: false,
      status: "ok",
      label: "Sin SLA",
      color: "gray",
    };
  }

  // Case is resolved - check if it was within SLA
  if (resolvedAt) {
    const resolved = new Date(resolvedAt);
    const wasOnTime = resolved <= deadline;

    return {
      hasDeadline: true,
      deadline,
      hoursRemaining: 0,
      isOverdue: !wasOnTime,
      isApproachingDeadline: false,
      status: wasOnTime ? "ok" : "overdue",
      label: wasOnTime ? "Resuelto a Tiempo" : "Resuelto Tarde",
      color: wasOnTime ? "green" : "red",
    };
  }

  // Case is still active - check current status
  const now = new Date();
  const hoursRemaining = (deadline.getTime() - now.getTime()) / (1000 * 60 * 60);

  // Overdue (past deadline)
  if (hoursRemaining < 0) {
    return {
      hasDeadline: true,
      deadline,
      hoursRemaining: 0,
      isOverdue: true,
      isApproachingDeadline: false,
      status: "overdue",
      label: `Vencido (${formatHoursOverdue(Math.abs(hoursRemaining))})`,
      color: "red",
    };
  }

  // Critical (< 6 hours remaining)
  if (hoursRemaining < 6) {
    return {
      hasDeadline: true,
      deadline,
      hoursRemaining,
      isOverdue: false,
      isApproachingDeadline: true,
      status: "critical",
      label: `${formatHoursRemaining(hoursRemaining)} restantes`,
      color: "orange",
    };
  }

  // Warning (< 12 hours remaining)
  if (hoursRemaining < 12) {
    return {
      hasDeadline: true,
      deadline,
      hoursRemaining,
      isOverdue: false,
      isApproachingDeadline: true,
      status: "warning",
      label: `${formatHoursRemaining(hoursRemaining)} restantes`,
      color: "yellow",
    };
  }

  // OK (> 12 hours remaining)
  return {
    hasDeadline: true,
    deadline,
    hoursRemaining,
    isOverdue: false,
    isApproachingDeadline: false,
    status: "ok",
    label: `${formatHoursRemaining(hoursRemaining)} restantes`,
    color: "green",
  };
}

/**
 * Format hours remaining in human-readable format
 */
function formatHoursRemaining(hours: number): string {
  if (hours < 1) {
    const minutes = Math.floor(hours * 60);
    return `${minutes} min`;
  }

  if (hours < 24) {
    return `${Math.floor(hours)}h ${Math.floor((hours % 1) * 60)}m`;
  }

  const days = Math.floor(hours / 24);
  const remainingHours = Math.floor(hours % 24);
  return `${days}d ${remainingHours}h`;
}

/**
 * Format hours overdue in human-readable format
 */
function formatHoursOverdue(hours: number): string {
  if (hours < 1) {
    const minutes = Math.floor(hours * 60);
    return `${minutes} min tarde`;
  }

  if (hours < 24) {
    return `${Math.floor(hours)}h tarde`;
  }

  const days = Math.floor(hours / 24);
  const remainingHours = Math.floor(hours % 24);
  return `${days}d ${remainingHours}h tarde`;
}

/**
 * Get badge variant for SLA status (for shadcn/ui Badge component)
 */
export function getSLABadgeVariant(status: SLAStatus["status"]): "default" | "secondary" | "destructive" | "outline" {
  switch (status) {
    case "ok":
      return "outline";
    case "warning":
      return "secondary";
    case "critical":
      return "default";
    case "overdue":
      return "destructive";
    default:
      return "outline";
  }
}
