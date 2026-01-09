/**
 * Official Document Templates
 *
 * Generates official annexes required by Bolivian educational protocols:
 * - Anexo 1: Acta de Registro (Registration Record)
 * - Anexo 2: Formulario de Referencia (Referral Form)
 */

import { ViolenceType, CaseSeverity, ReferralType, Gender } from "@prisma/client";

export interface Anexo1Data {
  caseNumber: string;
  schoolName: string;
  schoolCode: string;
  schoolAddress: string;
  incidentDate: Date;
  incidentTime: string;
  incidentLocation: string;

  violenceType: ViolenceType;
  severity: CaseSeverity;
  description: string;

  // Victim data (anonymized)
  victimAge?: number;
  victimGrade?: string;
  victimGender?: Gender;
  victimInternalCode?: string;

  // Aggressor data (anonymized)
  aggressorAge?: number;
  aggressorGrade?: string;
  aggressorGender?: Gender;
  aggressorInternalCode?: string;
  aggressorDescription?: string;

  witnesses?: string;
  immediateActions: string[];

  // Registration details
  registeredBy: string;
  registeredByRole: string;
  registrationDate: Date;
}

export interface Anexo2Data {
  // Referral form data
  referralNumber: string;
  caseNumber: string;
  schoolName: string;
  schoolCode: string;
  schoolAddress: string;
  schoolPhone?: string;

  // Referral destination
  referralType: ReferralType;
  referralInstitution: string;
  referralAddress?: string;

  // Case summary
  incidentDate: Date;
  violenceType: ViolenceType;
  severity: CaseSeverity;
  briefDescription: string;

  // Victim summary (anonymized)
  victimAge?: number;
  victimGrade?: string;
  victimGender?: Gender;

  // Reason for referral
  referralReason: string;
  urgency: "IMMEDIATE" | "URGENT" | "NORMAL";

  // Referral details
  referredBy: string;
  referredByRole: string;
  referralDate: Date;
  deadline?: Date;
}

/**
 * Generate Anexo 1: Acta de Registro
 * Official registration record for school violence cases
 */
export function generateAnexo1(data: Anexo1Data): string {
  const formattedDate = data.incidentDate.toLocaleDateString("es-BO", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const formattedRegistrationDate = data.registrationDate.toLocaleDateString("es-BO", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return `
═══════════════════════════════════════════════════════════════
                        ANEXO 1
              ACTA DE REGISTRO DE CASO DE VIOLENCIA
           EN EL ÁMBITO EDUCATIVO - COCHABAMBA
═══════════════════════════════════════════════════════════════

DATOS DE LA UNIDAD EDUCATIVA
────────────────────────────────────────────────────────────────
Unidad Educativa:    ${data.schoolName}
Código SIE:          ${data.schoolCode}
Dirección:           ${data.schoolAddress}

DATOS DEL INCIDENTE
────────────────────────────────────────────────────────────────
N° de Caso:          ${data.caseNumber}
Fecha del Incidente: ${formattedDate}
Hora del Incidente:  ${data.incidentTime}
Lugar del Incidente: ${data.incidentLocation}

Tipo de Violencia:   ${translateViolenceType(data.violenceType)}
Nivel de Gravedad:   ${translateSeverity(data.severity)}

DESCRIPCIÓN DE LOS HECHOS
────────────────────────────────────────────────────────────────
${data.description}

DATOS DE LA VÍCTIMA (Información Protegida - Uso Interno)
────────────────────────────────────────────────────────────────
Código Interno:      ${data.victimInternalCode || "No especificado"}
Edad:                ${data.victimAge ? `${data.victimAge} años` : "No especificada"}
Grado/Curso:         ${data.victimGrade || "No especificado"}
Género:              ${data.victimGender ? translateGender(data.victimGender) : "No especificado"}

DATOS DEL PRESUNTO AGRESOR (Información Protegida - Uso Interno)
────────────────────────────────────────────────────────────────
Código Interno:      ${data.aggressorInternalCode || "No especificado"}
Edad:                ${data.aggressorAge ? `${data.aggressorAge} años` : "No especificada"}
Grado/Curso:         ${data.aggressorGrade || "No especificado"}
Género:              ${data.aggressorGender ? translateGender(data.aggressorGender) : "No especificado"}
Descripción:         ${data.aggressorDescription || "No especificada"}

${data.witnesses ? `TESTIGOS
────────────────────────────────────────────────────────────────
${data.witnesses}
` : ""}

ACCIONES INMEDIATAS TOMADAS
────────────────────────────────────────────────────────────────
${data.immediateActions.map((action, i) => `${i + 1}. ${action}`).join("\n")}

REGISTRO
────────────────────────────────────────────────────────────────
Registrado por:      ${data.registeredBy}
Cargo:               ${data.registeredByRole}
Fecha de Registro:   ${formattedRegistrationDate}

═══════════════════════════════════════════════════════════════
Este documento fue generado automáticamente por el Sistema de
Monitoreo de Violencia Escolar (CEMSE-IA) de conformidad con la
normativa vigente del Estado Plurinacional de Bolivia.

Ley N° 548 - Código Niña, Niño y Adolescente
Ley N° 070 - Avelino Siñani - Elizardo Pérez
Ley N° 348 - Ley Integral para Garantizar a las Mujeres una Vida
Libre de Violencia
═══════════════════════════════════════════════════════════════
  `.trim();
}

/**
 * Generate Anexo 2: Formulario de Referencia
 * Official referral form to external institutions
 */
export function generateAnexo2(data: Anexo2Data): string {
  const formattedIncidentDate = data.incidentDate.toLocaleDateString("es-BO", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const formattedReferralDate = data.referralDate.toLocaleDateString("es-BO", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const deadlineText = data.deadline
    ? `Plazo Máximo: ${data.deadline.toLocaleDateString("es-BO", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })}`
    : "";

  return `
═══════════════════════════════════════════════════════════════
                        ANEXO 2
           FORMULARIO DE REFERENCIA A INSTITUCIÓN EXTERNA
           CASO DE VIOLENCIA EN EL ÁMBITO EDUCATIVO
═══════════════════════════════════════════════════════════════

DATOS DE LA UNIDAD EDUCATIVA REMITENTE
────────────────────────────────────────────────────────────────
Unidad Educativa:    ${data.schoolName}
Código SIE:          ${data.schoolCode}
Dirección:           ${data.schoolAddress}
Teléfono:            ${data.schoolPhone || "No especificado"}

DATOS DE LA INSTITUCIÓN DESTINATARIA
────────────────────────────────────────────────────────────────
Institución:         ${data.referralInstitution}
Tipo de Derivación:  ${translateReferralType(data.referralType)}
${data.referralAddress ? `Dirección:           ${data.referralAddress}` : ""}

DATOS DEL CASO
────────────────────────────────────────────────────────────────
N° de Caso:          ${data.caseNumber}
N° de Referencia:    ${data.referralNumber}
Fecha del Incidente: ${formattedIncidentDate}
Tipo de Violencia:   ${translateViolenceType(data.violenceType)}
Nivel de Gravedad:   ${translateSeverity(data.severity)}

RESUMEN DEL CASO
────────────────────────────────────────────────────────────────
${data.briefDescription}

DATOS DE LA VÍCTIMA (Información Protegida)
────────────────────────────────────────────────────────────────
Edad:                ${data.victimAge ? `${data.victimAge} años` : "No especificada"}
Grado/Curso:         ${data.victimGrade || "No especificado"}
Género:              ${data.victimGender ? translateGender(data.victimGender) : "No especificado"}

MOTIVO DE LA DERIVACIÓN
────────────────────────────────────────────────────────────────
${data.referralReason}

NIVEL DE URGENCIA:   ${translateUrgency(data.urgency)}
${deadlineText}

SOLICITUD
────────────────────────────────────────────────────────────────
De conformidad con la normativa vigente y los protocolos
establecidos, se solicita respetuosamente la intervención de
${data.referralInstitution} para el abordaje de este caso según
las competencias institucionales.

Se requiere contrarreferencia con las acciones realizadas y
recomendaciones para el seguimiento del caso desde la unidad
educativa.

DATOS DE REFERENCIA
────────────────────────────────────────────────────────────────
Referido por:        ${data.referredBy}
Cargo:               ${data.referredByRole}
Fecha de Referencia: ${formattedReferralDate}

═══════════════════════════════════════════════════════════════

ESPACIO PARA CONTRARREFERENCIA (Uso de la institución receptora)
────────────────────────────────────────────────────────────────

Acciones Realizadas:
_________________________________________________________________
_________________________________________________________________
_________________________________________________________________
_________________________________________________________________

Recomendaciones para la Unidad Educativa:
_________________________________________________________________
_________________________________________________________________
_________________________________________________________________
_________________________________________________________________

Responsable:         _____________________________________________
Cargo:               _____________________________________________
Fecha:               _____________________________________________
Firma y Sello:       _____________________________________________

═══════════════════════════════════════════════════════════════
Este documento fue generado automáticamente por el Sistema de
Monitoreo de Violencia Escolar (CEMSE-IA) de conformidad con la
normativa vigente del Estado Plurinacional de Bolivia.

Marco Legal:
• Ley N° 548 - Código Niña, Niño y Adolescente (2014)
• Ley N° 070 - Avelino Siñani - Elizardo Pérez (2010)
• Ley N° 348 - Ley Integral para Garantizar a las Mujeres
  una Vida Libre de Violencia (2013)
• Resolución Ministerial 0864/2019 - Protocolo de Prevención,
  Actuación y Denuncia
═══════════════════════════════════════════════════════════════
  `.trim();
}

// Helper translation functions
function translateViolenceType(type: ViolenceType): string {
  const translations: Record<ViolenceType, string> = {
    // School - Interpersonal
    PEER_VIOLENCE: "Violencia Entre Pares",
    HIERARCHICAL: "Violencia Jerárquica",
    DATING_VIOLENCE: "Violencia en el Noviazgo",
    DISCRIMINATION: "Discriminación",
    // School - Self-inflicted
    DRUG_CONSUMPTION: "Consumo de Drogas",
    CUTTING: "Cutting/Autolesiones",
    SUICIDE: "Suicidio/Intento de Suicidio",
    SELF_HARM_OTHER: "Otras Autolesiones",
    // School - Digital
    CYBERBULLYING: "Ciberbullying",
    EXTORTION: "Extorsión Digital",
    INTIMATE_DATA_SHARING: "Difusión de Datos Íntimos",
    DIGITAL_TRAFFICKING: "Trata y Tráfico Digital",
    // Intrafamily - Physical
    PHYSICAL: "Violencia Física",
    // Intrafamily - Psychological
    PSYCHOLOGICAL: "Violencia Psicológica",
    // Intrafamily - Sexual
    RAPE: "Violación",
    SEXUAL_ABUSE: "Abuso Sexual",
    STATUTORY_RAPE: "Estupro",
    TRAFFICKING: "Trata y Tráfico",
    // Intrafamily - Labor
    LABOR_EXPLOITATION: "Explotación Laboral",
    // Intrafamily - Omission
    NEGLECT: "Negligencia",
    RESPONSIBILITY_OMISSION: "Omisión de Responsabilidades",
    // Teen pregnancy
    TEEN_PREGNANCY: "Embarazo Adolescente",
    // Legacy types
    VERBAL: "Violencia Verbal",
    SEXUAL: "Violencia Sexual",
    PROPERTY_DAMAGE: "Daño a Propiedad",
    FAMILY_VIOLENCE: "Violencia Familiar",
    DRUGS: "Drogas (presencia/consumo/tráfico)",
    OTHER: "Otro",
  };
  return translations[type] || type;
}

function translateSeverity(severity: CaseSeverity): string {
  const translations: Record<CaseSeverity, string> = {
    LIGHT: "Leve",
    MEDIUM: "Medio",
    SEVERE: "Grave",
  };
  return translations[severity] || severity;
}

function translateGender(gender: Gender): string {
  const translations: Record<Gender, string> = {
    MALE: "Masculino",
    FEMALE: "Femenino",
    OTHER: "Otro",
    PREFER_NOT_TO_SAY: "Prefiero no decir",
  };
  return translations[gender] || gender;
}

function translateReferralType(type: ReferralType): string {
  const translations: Record<ReferralType, string> = {
    DNA: "Defensoría de la Niñez y Adolescencia (DNA)",
    SLIM: "Servicio Legal Integral Municipal (SLIM)",
    MP: "Ministerio Público (MP)",
    SALUD: "Servicios de Salud",
    DDE: "Dirección Departamental de Educación (DDE)",
    FELCN: "Fuerza Especial de Lucha Contra el Narcotráfico (FELCN)",
    PROTECTION_SERVICES: "Servicios de Protección",
    CAP_INTERNAL: "Comisión de Convivencia Pacífica (CAP) - Interno",
  };
  return translations[type] || type;
}

function translateUrgency(urgency: "IMMEDIATE" | "URGENT" | "NORMAL"): string {
  const translations = {
    IMMEDIATE: "INMEDIATO (requiere atención inmediata)",
    URGENT: "URGENTE (requiere atención en 24 horas)",
    NORMAL: "NORMAL (seguimiento regular)",
  };
  return translations[urgency] || urgency;
}
