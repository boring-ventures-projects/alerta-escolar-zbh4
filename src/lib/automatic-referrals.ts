/**
 * Automatic Referrals System
 *
 * Handles automatic referral logic based on case characteristics:
 * - Sexual violence < 18 years → DNA (≤24h)
 * - Sexual violence ≥ 18 years → SLIM (≤24h)
 * - Severe cases → Automatic alerts to DDE and DNA
 * - Director as aggressor → Activate alternate role
 */

import {
  ViolenceType,
  CaseSeverity,
  ReferralType,
  DrugClassification,
  DrugsSituation,
} from "@prisma/client";

export interface ReferralRule {
  shouldRefer: boolean;
  referralType?: ReferralType;
  deadline?: Date; // Deadline for referral (e.g., 24h)
  autoAlert?: boolean; // Send automatic alert to DDE/DNA
  reason: string;
  urgency: "IMMEDIATE" | "URGENT" | "NORMAL";
}

export interface AutoReferralDecision {
  primaryReferral?: ReferralRule;
  secondaryReferrals: ReferralRule[];
  activateAlternateRole: boolean;
  alternateRoleReason?: string;
}

/**
 * Determine automatic referral based on case characteristics
 */
export function determineAutomaticReferral(params: {
  violenceType: ViolenceType;
  severity: CaseSeverity;
  victimAge?: number;
  aggressorIsDirector?: boolean;
  hasInjuries?: boolean;
  requiresImmediate?: boolean;
  // New drugs-specific parameters
  drugClassification?: DrugClassification | null;
  drugsSituation?: DrugsSituation | null;
}): AutoReferralDecision {
  const {
    violenceType,
    severity,
    victimAge,
    aggressorIsDirector,
    hasInjuries,
    requiresImmediate,
    drugClassification,
    drugsSituation,
  } = params;

  const decision: AutoReferralDecision = {
    secondaryReferrals: [],
    activateAlternateRole: aggressorIsDirector || false,
    alternateRoleReason: aggressorIsDirector
      ? "Director is identified as the aggressor in this case"
      : undefined,
  };

  // RULE 1: Sexual violence - automatic referral based on age
  if (violenceType === "SEXUAL") {
    if (victimAge !== undefined) {
      if (victimAge < 18) {
        decision.primaryReferral = {
          shouldRefer: true,
          referralType: "DNA",
          deadline: get24HourDeadline(),
          autoAlert: true,
          reason: "Sexual violence against minor (< 18 years) requires immediate DNA referral",
          urgency: "IMMEDIATE",
        };
      } else {
        decision.primaryReferral = {
          shouldRefer: true,
          referralType: "SLIM",
          deadline: get24HourDeadline(),
          autoAlert: true,
          reason: "Sexual violence against adult (≥ 18 years) requires SLIM referral",
          urgency: "IMMEDIATE",
        };
      }
    } else {
      // Age unknown - default to DNA for safety
      decision.primaryReferral = {
        shouldRefer: true,
        referralType: "DNA",
        deadline: get24HourDeadline(),
        autoAlert: true,
        reason: "Sexual violence with unknown victim age - defaulting to DNA for protection",
        urgency: "IMMEDIATE",
      };
    }

    // Always add MP for sexual violence
    decision.secondaryReferrals.push({
      shouldRefer: true,
      referralType: "MP",
      deadline: get24HourDeadline(),
      autoAlert: false,
      reason: "Sexual violence requires criminal investigation by MP",
      urgency: "IMMEDIATE",
    });

    // Add health services if injuries or immediate care needed
    if (hasInjuries || requiresImmediate) {
      decision.secondaryReferrals.push({
        shouldRefer: true,
        referralType: "SALUD",
        deadline: getImmediateDeadline(),
        autoAlert: false,
        reason: "Medical attention required for victim",
        urgency: "IMMEDIATE",
      });
    }
  }

  // RULE 2: Severe cases (any type) - automatic DDE alert
  if (severity === "SEVERE") {
    if (!decision.primaryReferral) {
      decision.primaryReferral = {
        shouldRefer: true,
        referralType: victimAge && victimAge < 18 ? "DNA" : "SLIM",
        deadline: get24HourDeadline(),
        autoAlert: true,
        reason: `Severe ${violenceType.toLowerCase()} case requires external intervention`,
        urgency: "URGENT",
      };
    }

    // Ensure DDE is always alerted for severe cases
    if (!decision.secondaryReferrals.some((r) => r.referralType === "DDE")) {
      decision.secondaryReferrals.push({
        shouldRefer: true,
        referralType: "DDE",
        deadline: get24HourDeadline(),
        autoAlert: true,
        reason: "DDE supervision required for severe case",
        urgency: "URGENT",
      });
    }
  }

  // RULE 3: Injuries or medical emergency
  if (hasInjuries || requiresImmediate) {
    if (!decision.secondaryReferrals.some((r) => r.referralType === "SALUD")) {
      decision.secondaryReferrals.push({
        shouldRefer: true,
        referralType: "SALUD",
        deadline: getImmediateDeadline(),
        autoAlert: false,
        reason: "Medical attention required",
        urgency: "IMMEDIATE",
      });
    }
  }

  // RULE 4: Drugs cases - Differentiated referral based on classification and situation
  if (violenceType === "DRUGS") {
    // NEW LOGIC: Handle drugs based on classification and situation
    if (drugsSituation && drugClassification) {
      switch (drugsSituation) {
        case "PRESENCE":
          // GUÍA 1: Droga encontrada sin propietario
          if (drugClassification === "ILLICIT") {
            // Drogas ilícitas: FELCN debe recoger
            decision.primaryReferral = {
              shouldRefer: true,
              referralType: "FELCN",
              deadline: getEndOfDayDeadline(),
              autoAlert: false,
              reason:
                "Guía 1: Presencia de droga ilícita encontrada en U.E. - FELCN debe recoger sustancia antes del cierre de jornada",
              urgency: "URGENT",
            };
          } else {
            // Drogas lícitas: NO se deriva, se destruye ante testigos
            // NO primary referral, se maneja internamente
            decision.primaryReferral = undefined;
          }
          break;

        case "POSSESSION_LICIT":
          // GUÍA 2: Tenencia de drogas lícitas (tabaco/alcohol)
          // NO deriva a FELCN, solo a DNA para orientación
          decision.primaryReferral = {
            shouldRefer: true,
            referralType: "DNA",
            deadline: get24HourDeadline(),
            autoAlert: false,
            reason:
              "Guía 2: Tenencia de droga lícita (alcohol/tabaco) - DNA para orientación y apoyo familiar (NO penal)",
            urgency: "NORMAL",
          };
          break;

        case "POSSESSION_ILLICIT":
          // GUÍA 2: Tenencia de drogas ilícitas
          decision.primaryReferral = {
            shouldRefer: true,
            referralType: "FELCN",
            deadline: getEndOfDayDeadline(),
            autoAlert: false,
            reason:
              "Guía 2: Tenencia de droga ilícita - FELCN debe recoger sustancia antes del cierre de jornada",
            urgency: "URGENT",
          };

          // DNA si es menor
          if (victimAge && victimAge < 18) {
            decision.secondaryReferrals.push({
              shouldRefer: true,
              referralType: "DNA",
              deadline: get24HourDeadline(),
              autoAlert: true,
              reason: "Menor involucrado en tenencia de droga ilícita",
              urgency: "URGENT",
            });
          }
          break;

        case "HELP_REQUEST":
          // GUÍA 3: Estudiante solicita ayuda por consumo
          // NO deriva a FELCN, solo DNA para apoyo (NO penal)
          decision.primaryReferral = {
            shouldRefer: true,
            referralType: "DNA",
            deadline: get24HourDeadline(),
            autoAlert: false,
            reason:
              "Guía 3: Estudiante solicita ayuda por problema de consumo - DNA para estrategia de apoyo (NO penal)",
            urgency: "NORMAL",
          };
          break;

        case "CONSUMPTION_SIMPLE":
          // GUÍA 3: Consumo detectado sin intoxicación
          decision.primaryReferral = {
            shouldRefer: true,
            referralType: "DNA",
            deadline: get24HourDeadline(),
            autoAlert: false,
            reason:
              "Guía 3: Consumo de drogas detectado - DNA para apoyo y seguimiento",
            urgency: "URGENT",
          };

          // Si droga es ilícita, también FELCN
          if (drugClassification === "ILLICIT") {
            decision.secondaryReferrals.push({
              shouldRefer: true,
              referralType: "FELCN",
              deadline: getEndOfDayDeadline(),
              autoAlert: false,
              reason: "Consumo de droga ilícita - FELCN para investigación",
              urgency: "URGENT",
            });
          }
          break;

        case "CONSUMPTION_INTOXICATION":
          // GUÍA 3: Consumo con signos de intoxicación - EMERGENCIA MÉDICA
          decision.primaryReferral = {
            shouldRefer: true,
            referralType: "SALUD",
            deadline: getImmediateDeadline(),
            autoAlert: false,
            reason:
              "Guía 3: Intoxicación por drogas - Atención médica INMEDIATA requerida",
            urgency: "IMMEDIATE",
          };

          // DNA para seguimiento
          decision.secondaryReferrals.push({
            shouldRefer: true,
            referralType: "DNA",
            deadline: get24HourDeadline(),
            autoAlert: true,
            reason: "Intoxicación de menor - DNA para protección y seguimiento",
            urgency: "IMMEDIATE",
          });

          // FELCN si droga ilícita
          if (drugClassification === "ILLICIT") {
            decision.secondaryReferrals.push({
              shouldRefer: true,
              referralType: "FELCN",
              deadline: getEndOfDayDeadline(),
              autoAlert: false,
              reason: "Intoxicación con droga ilícita - FELCN para investigación",
              urgency: "URGENT",
            });
          }
          break;

        case "TRAFFICKING_SUSPECTED":
          // GUÍA 4: Presunción de venta/microtráfico
          decision.primaryReferral = {
            shouldRefer: true,
            referralType: "FELCN",
            deadline: getImmediateDeadline(),
            autoAlert: true,
            reason:
              "Guía 4: Presunción de microtráfico - FELCN para investigación INMEDIATA",
            urgency: "IMMEDIATE",
          };

          // DNA para protección del menor
          decision.secondaryReferrals.push({
            shouldRefer: true,
            referralType: "DNA",
            deadline: getImmediateDeadline(),
            autoAlert: true,
            reason: "Presunción de microtráfico - DNA para protección del menor",
            urgency: "IMMEDIATE",
          });

          // MP para denuncia penal
          decision.secondaryReferrals.push({
            shouldRefer: true,
            referralType: "MP",
            deadline: get24HourDeadline(),
            autoAlert: true,
            reason: "Presunción de microtráfico - Denuncia penal a MP",
            urgency: "IMMEDIATE",
          });
          break;
      }
    } else {
      // LEGACY: Si no tiene clasificación ni situación, usar lógica antigua
      decision.primaryReferral = {
        shouldRefer: true,
        referralType: "FELCN",
        deadline: getEndOfDayDeadline(),
        autoAlert: false,
        reason:
          "Caso de drogas sin clasificación específica - FELCN por defecto",
        urgency: "URGENT",
      };

      if (victimAge && victimAge < 18) {
        decision.secondaryReferrals.push({
          shouldRefer: true,
          referralType: "DNA",
          deadline: get24HourDeadline(),
          autoAlert: true,
          reason: "Menor involucrado en incidente de drogas",
          urgency: "URGENT",
        });
      }
    }
  }

  // RULE 5: Family violence
  if (violenceType === "FAMILY_VIOLENCE") {
    decision.primaryReferral = {
      shouldRefer: true,
      referralType: victimAge && victimAge < 18 ? "DNA" : "SLIM",
      deadline: severity === "SEVERE" ? get24HourDeadline() : get72HourDeadline(),
      autoAlert: severity === "SEVERE",
      reason: "Family violence requires protection services intervention",
      urgency: severity === "SEVERE" ? "URGENT" : "NORMAL",
    };
  }

  // RULE 6: Trafficking
  if (violenceType === "TRAFFICKING") {
    decision.primaryReferral = {
      shouldRefer: true,
      referralType: "MP",
      deadline: getImmediateDeadline(),
      autoAlert: true,
      reason: "Human trafficking is a serious crime requiring immediate MP intervention",
      urgency: "IMMEDIATE",
    };

    decision.secondaryReferrals.push({
      shouldRefer: true,
      referralType: "DNA",
      deadline: getImmediateDeadline(),
      autoAlert: true,
      reason: "DNA protection required for trafficking victim",
      urgency: "IMMEDIATE",
    });

    decision.secondaryReferrals.push({
      shouldRefer: true,
      referralType: "DDE",
      deadline: get24HourDeadline(),
      autoAlert: true,
      reason: "DDE must be informed of trafficking case",
      urgency: "IMMEDIATE",
    });
  }

  return decision;
}

/**
 * Get deadline 24 hours from now
 */
function get24HourDeadline(): Date {
  const deadline = new Date();
  deadline.setHours(deadline.getHours() + 24);
  return deadline;
}

/**
 * Get deadline 72 hours from now
 */
function get72HourDeadline(): Date {
  const deadline = new Date();
  deadline.setHours(deadline.getHours() + 72);
  return deadline;
}

/**
 * Get immediate deadline (1 hour from now)
 */
function getImmediateDeadline(): Date {
  const deadline = new Date();
  deadline.setHours(deadline.getHours() + 1);
  return deadline;
}

/**
 * Get end of day deadline (6 PM today)
 */
function getEndOfDayDeadline(): Date {
  const deadline = new Date();
  deadline.setHours(18, 0, 0, 0);

  // If it's already past 6 PM, set to 6 PM tomorrow
  if (deadline < new Date()) {
    deadline.setDate(deadline.getDate() + 1);
  }

  return deadline;
}

/**
 * Check if a referral deadline has been violated
 */
export function isReferralOverdue(referralDeadline: Date): boolean {
  return new Date() > referralDeadline;
}

/**
 * Calculate hours remaining until deadline
 */
export function getHoursUntilDeadline(deadline: Date): number {
  const now = new Date();
  const diff = deadline.getTime() - now.getTime();
  return Math.max(0, diff / (1000 * 60 * 60));
}

/**
 * Check if a referral is approaching its deadline (within 6 hours)
 */
export function isReferralApproachingDeadline(
  referralDeadline: Date,
  thresholdHours: number = 6
): boolean {
  const hoursRemaining = getHoursUntilDeadline(referralDeadline);
  return hoursRemaining > 0 && hoursRemaining <= thresholdHours;
}

/**
 * Generate pre-filled referral template based on case data
 */
export function generateReferralTemplate(params: {
  caseNumber: string;
  violenceType: ViolenceType;
  severity: CaseSeverity;
  referralType: ReferralType;
  schoolName: string;
  incidentDate: Date;
  victimAge?: number;
  description: string;
}): string {
  const {
    caseNumber,
    violenceType,
    severity,
    referralType,
    schoolName,
    incidentDate,
    victimAge,
    description,
  } = params;

  const formattedDate = incidentDate.toLocaleDateString("es-BO");

  // This would be replaced with actual document templates
  return `
DERIVACIÓN A ${referralType}

Caso N°: ${caseNumber}
Unidad Educativa: ${schoolName}
Fecha de incidente: ${formattedDate}
Tipo de violencia: ${violenceType}
Gravedad: ${severity}
Edad de la víctima: ${victimAge || "No especificada"}

DESCRIPCIÓN:
${description}

SOLICITUD:
Se solicita la intervención de ${referralType} para el abordaje de este caso según las competencias institucionales.

---
Este documento fue generado automáticamente por el Sistema de Monitoreo de Violencia Escolar.
  `.trim();
}
