/**
 * SLA Manager
 *
 * Manages Service Level Agreements (SLAs) for the case management system:
 * - Referral deadlines (≤24h for severe cases)
 * - FELCN arrival deadlines (end of day for drug cases)
 * - Protection measure deadlines
 * - Follow-up activity deadlines
 * - Counter-referral response deadlines
 */

import {
  Alert,
  AlertType,
  AlertSeverity,
} from "@prisma/client";
import { prisma } from "@/lib/prisma/client";

export interface SLAViolation {
  caseId: string;
  violationType: AlertType;
  deadline: Date;
  hoursOverdue: number;
  severity: AlertSeverity;
  description: string;
  shouldEscalate: boolean;
  escalateTo?: string; // e.g., "DDE", "DNA"
}

export interface SLACheck {
  isPassing: boolean;
  violations: SLAViolation[];
  warnings: SLAViolation[]; // Approaching deadline but not violated yet
}

/**
 * Check SLA compliance for a case
 */
export async function checkCaseSLA(caseId: string): Promise<SLACheck> {
  const caseData = await prisma.case.findUnique({
    where: { id: caseId },
    include: {
      referrals: true,
      protectionPlan: true,
      alerts: {
        where: {
          status: { in: ["OPEN", "ACKNOWLEDGED", "IN_PROGRESS"] },
        },
      },
    },
  });

  if (!caseData) {
    throw new Error(`Case ${caseId} not found`);
  }

  const violations: SLAViolation[] = [];
  const warnings: SLAViolation[] = [];

  // Check 1: Referral deadline for severe cases
  if (caseData.requiresReferral && caseData.referralDeadline) {
    const hoursOverdue = getHoursOverdue(caseData.referralDeadline);
    const hoursRemaining = -hoursOverdue;

    if (hoursOverdue > 0) {
      // SLA violated
      violations.push({
        caseId: caseData.id,
        violationType: "SLA_VIOLATION",
        deadline: caseData.referralDeadline,
        hoursOverdue,
        severity: caseData.severity === "SEVERE" ? "CRITICAL" : "HIGH",
        description: `Referral deadline exceeded by ${hoursOverdue.toFixed(1)} hours`,
        shouldEscalate: hoursOverdue > 12, // Escalate if more than 12h overdue
        escalateTo: "DDE",
      });
    } else if (hoursRemaining <= 6 && hoursRemaining > 0) {
      // Approaching deadline
      warnings.push({
        caseId: caseData.id,
        violationType: "REFERRAL_OVERDUE",
        deadline: caseData.referralDeadline,
        hoursOverdue: 0,
        severity: "MEDIUM",
        description: `Referral deadline approaching: ${hoursRemaining.toFixed(1)} hours remaining`,
        shouldEscalate: false,
      });
    }
  }

  // Check 2: Severe case without referral after registration
  if (
    caseData.severity === "SEVERE" &&
    !caseData.referredAt &&
    caseData.requiresReferral
  ) {
    const hoursSinceCreation = getHoursSince(caseData.createdAt);
    if (hoursSinceCreation > 24) {
      violations.push({
        caseId: caseData.id,
        violationType: "SEVERE_CASE_NO_REFERRAL",
        deadline: new Date(caseData.createdAt.getTime() + 24 * 60 * 60 * 1000),
        hoursOverdue: hoursSinceCreation - 24,
        severity: "CRITICAL",
        description: `Severe case has no referral ${hoursSinceCreation.toFixed(1)} hours after creation`,
        shouldEscalate: true,
        escalateTo: "DDE",
      });
    }
  }

  // Check 3: Pending referrals with deadlines
  for (const referral of caseData.referrals) {
    if (referral.status === "PENDING" || referral.status === "SENT") {
      // Check for acknowledgment deadline (24h after sent)
      if (referral.status === "SENT" && !referral.acknowledgmentAt) {
        const hoursSinceSent = getHoursSince(referral.sentAt);
        if (hoursSinceSent > 24) {
          violations.push({
            caseId: caseData.id,
            violationType: "REFERRAL_OVERDUE",
            deadline: new Date(referral.sentAt.getTime() + 24 * 60 * 60 * 1000),
            hoursOverdue: hoursSinceSent - 24,
            severity: "HIGH",
            description: `Referral to ${referral.referralType} not acknowledged after ${hoursSinceSent.toFixed(1)} hours`,
            shouldEscalate: hoursSinceSent > 48,
            escalateTo: "DDE",
          });
        }
      }

      // Check response deadline
      if (referral.responseDeadline) {
        const hoursOverdue = getHoursOverdue(referral.responseDeadline);
        if (hoursOverdue > 0) {
          violations.push({
            caseId: caseData.id,
            violationType: "COUNTER_REFERRAL_MISSING",
            deadline: referral.responseDeadline,
            hoursOverdue,
            severity: "MEDIUM",
            description: `Counter-referral from ${referral.referralType} overdue by ${hoursOverdue.toFixed(1)} hours`,
            shouldEscalate: hoursOverdue > 72,
          });
        }
      }
    }
  }

  // Check 4: Protection plan review deadlines
  if (caseData.protectionPlan && caseData.protectionPlan.nextReviewDate) {
    const hoursOverdue = getHoursOverdue(caseData.protectionPlan.nextReviewDate);
    if (hoursOverdue > 0) {
      violations.push({
        caseId: caseData.id,
        violationType: "PROTECTION_MEASURE_OVERDUE",
        deadline: caseData.protectionPlan.nextReviewDate,
        hoursOverdue,
        severity: "MEDIUM",
        description: `Protection plan review overdue by ${hoursOverdue.toFixed(1)} hours`,
        shouldEscalate: hoursOverdue > 168, // 1 week
      });
    } else if (hoursOverdue > -24 && hoursOverdue < 0) {
      // Review due in next 24 hours
      warnings.push({
        caseId: caseData.id,
        violationType: "PROTECTION_MEASURE_OVERDUE",
        deadline: caseData.protectionPlan.nextReviewDate,
        hoursOverdue: 0,
        severity: "LOW",
        description: `Protection plan review due in ${Math.abs(hoursOverdue).toFixed(1)} hours`,
        shouldEscalate: false,
      });
    }
  }

  return {
    isPassing: violations.length === 0,
    violations,
    warnings,
  };
}

/**
 * Create alerts for SLA violations
 */
export async function createSLAViolationAlerts(
  violations: SLAViolation[],
  assignToUserId?: string
): Promise<Alert[]> {
  const alerts: Alert[] = [];

  for (const violation of violations) {
    const alert = await prisma.alert.create({
      data: {
        alertType: violation.violationType,
        rule: `SLA_CHECK_${violation.violationType}`,
        severity: violation.severity,
        title: getSLAAlertTitle(violation.violationType),
        description: violation.description,
        status: "OPEN",
        caseId: violation.caseId,
        assignedTo: assignToUserId,
        escalated: violation.shouldEscalate,
        escalatedAt: violation.shouldEscalate ? new Date() : null,
        escalatedTo: violation.escalateTo,
        metadata: {
          deadline: violation.deadline.toISOString(),
          hoursOverdue: violation.hoursOverdue,
          shouldEscalate: violation.shouldEscalate,
        },
      },
    });

    alerts.push(alert);
  }

  return alerts;
}

/**
 * Check all active cases for SLA violations
 * This should be run periodically (e.g., every hour via cron job)
 */
export async function checkAllCasesSLA(): Promise<{
  totalChecked: number;
  totalViolations: number;
  alertsCreated: number;
}> {
  const activeCases = await prisma.case.findMany({
    where: {
      status: {
        in: [
          "REGISTERED",
          "CLASSIFIED",
          "RISK_ASSESSED",
          "REFERRED",
          "PROTECTION_PLAN_ACTIVE",
          "FOLLOW_UP",
          "AWAITING_COUNTER_REFERRAL",
        ],
      },
      isDeleted: false,
    },
    select: { id: true },
  });

  let totalViolations = 0;
  let alertsCreated = 0;

  for (const caseItem of activeCases) {
    const slaCheck = await checkCaseSLA(caseItem.id);

    if (!slaCheck.isPassing) {
      totalViolations += slaCheck.violations.length;

      // Create alerts for violations that don't already have open alerts
      const existingAlerts = await prisma.alert.findMany({
        where: {
          caseId: caseItem.id,
          alertType: {
            in: slaCheck.violations.map((v) => v.violationType),
          },
          status: { in: ["OPEN", "ACKNOWLEDGED", "IN_PROGRESS"] },
        },
      });

      // Only create alerts for new violations
      const newViolations = slaCheck.violations.filter(
        (v) =>
          !existingAlerts.some(
            (a) =>
              a.alertType === v.violationType &&
              a.status !== "RESOLVED" &&
              a.status !== "DISMISSED"
          )
      );

      if (newViolations.length > 0) {
        const alerts = await createSLAViolationAlerts(newViolations);
        alertsCreated += alerts.length;
      }
    }
  }

  return {
    totalChecked: activeCases.length,
    totalViolations,
    alertsCreated,
  };
}

/**
 * Calculate 24-hour deadline for severe cases
 */
export function calculate24HourDeadline(fromDate: Date = new Date()): Date {
  const deadline = new Date(fromDate);
  deadline.setHours(deadline.getHours() + 24);
  return deadline;
}

/**
 * Calculate end-of-day deadline (for FELCN cases)
 */
export function calculateEndOfDayDeadline(): Date {
  const deadline = new Date();
  deadline.setHours(18, 0, 0, 0); // 6 PM

  // If it's already past 6 PM, set to 6 PM today (for logging purposes)
  // In practice, FELCN cases should be handled same-day
  return deadline;
}

/**
 * Get hours since a given date
 */
function getHoursSince(date: Date): number {
  const now = new Date();
  const diff = now.getTime() - date.getTime();
  return diff / (1000 * 60 * 60);
}

/**
 * Get hours overdue (positive if overdue, negative if time remaining)
 */
function getHoursOverdue(deadline: Date): number {
  const now = new Date();
  const diff = now.getTime() - deadline.getTime();
  return diff / (1000 * 60 * 60);
}

/**
 * Get human-readable alert title for SLA violation type
 */
function getSLAAlertTitle(violationType: AlertType): string {
  const titles: Record<AlertType, string> = {
    SLA_VIOLATION: "Violación de SLA",
    REFERRAL_OVERDUE: "Derivación Vencida",
    PROTECTION_MEASURE_OVERDUE: "Medida de Protección Vencida",
    FOLLOW_UP_OVERDUE: "Seguimiento Vencido",
    ALTERNATE_ROLE_ACTIVATED: "Rol Alterno Activado",
    COUNTER_REFERRAL_MISSING: "Contrarreferencia Pendiente",
    FELCN_NO_SHOW: "FELCN No Se Presentó",
    SEVERE_CASE_NO_REFERRAL: "Caso Grave Sin Derivación",
    FAMILY_NOT_NOTIFIED_24H: "Familia No Notificada en 24h",
    FAMILY_NO_ATTENDANCE: "Familia No Asistió",
    FAMILY_AGREEMENT_NOT_SIGNED: "Acuerdo Familiar No Firmado",
    SYSTEM: "Alerta del Sistema",
  };

  return titles[violationType] || "Alerta SLA";
}

/**
 * Mark case referral deadline as violated
 */
export async function markReferralDeadlineViolated(
  caseId: string,
  reason: string
): Promise<void> {
  await prisma.case.update({
    where: { id: caseId },
    data: {
      slaViolated: true,
      slaViolatedReason: reason,
    },
  });
}

/**
 * Check if FELCN deadline is approaching (for drug cases)
 */
export function isFELCNDeadlineApproaching(): boolean {
  const now = new Date();
  const endOfDay = calculateEndOfDayDeadline();
  const hoursRemaining = (endOfDay.getTime() - now.getTime()) / (1000 * 60 * 60);

  return hoursRemaining <= 2 && hoursRemaining > 0; // Alert if less than 2 hours remaining
}

/**
 * Get SLA summary for a school
 */
export async function getSchoolSLASummary(schoolId: string): Promise<{
  totalCases: number;
  casesInCompliance: number;
  casesWithViolations: number;
  averageReferralTime: number; // in hours
  criticalAlerts: number;
}> {
  const cases = await prisma.case.findMany({
    where: {
      schoolId,
      status: {
        notIn: ["CLOSED", "ARCHIVED", "DELETED_LOGICAL"],
      },
      isDeleted: false,
    },
    include: {
      alerts: {
        where: {
          status: { in: ["OPEN", "ACKNOWLEDGED", "IN_PROGRESS"] },
        },
      },
    },
  });

  let casesInCompliance = 0;
  let casesWithViolations = 0;
  let totalReferralTime = 0;
  let referralCount = 0;
  let criticalAlerts = 0;

  for (const caseItem of cases) {
    const slaCheck = await checkCaseSLA(caseItem.id);

    if (slaCheck.isPassing) {
      casesInCompliance++;
    } else {
      casesWithViolations++;
    }

    // Calculate referral time
    if (caseItem.referredAt) {
      const hoursTaken = getHoursSince(caseItem.createdAt);
      totalReferralTime += hoursTaken;
      referralCount++;
    }

    // Count critical alerts
    criticalAlerts += caseItem.alerts.filter((a) => a.severity === "CRITICAL").length;
  }

  return {
    totalCases: cases.length,
    casesInCompliance,
    casesWithViolations,
    averageReferralTime: referralCount > 0 ? totalReferralTime / referralCount : 0,
    criticalAlerts,
  };
}
