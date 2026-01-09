import { Case, Role } from '@prisma/client';
import { translateSchoolLevel, translateGrade } from './translations';

/**
 * Tipo para datos de caso anonimizados
 */
export interface AnonymizedCase extends Omit<Case, 'victimName' | 'aggressorName'> {
  victimName?: string | null;
  aggressorName?: string | null;
  creator?: {
    id: string;
    name: string;
    email?: string;
    role: string;
  } | null;
}

/**
 * Profile subset for anonymization checks
 */
export interface ProfileForAnonymization {
  id: string;
  role: Role;
  schoolId: string | null;
}

/**
 * Determina si un usuario puede ver datos completos de un caso
 */
export function canViewFullCaseData(
  profile: ProfileForAnonymization | null,
  caseData: {
    schoolId: string | null;
    createdBy: string;
    alternateRoleActivated?: boolean;
    alternateRoleUserId?: string | null;
  }
): boolean {
  if (!profile) return false;

  // SUPER_ADMIN y ADMIN pueden ver todo
  if (profile.role === 'SUPER_ADMIN' || profile.role === 'ADMIN') {
    return true;
  }

  // Si hay rol alterno activado, solo el rol alterno asignado puede ver datos completos
  if (caseData.alternateRoleActivated) {
    return caseData.alternateRoleUserId === profile.id;
  }

  // Director puede ver casos completos de su unidad educativa
  if (profile.role === 'DIRECTOR' && profile.schoolId === caseData.schoolId) {
    return true;
  }

  // Profesor puede ver casos completos solo de los casos que creó
  if (profile.role === 'PROFESOR' && profile.id === caseData.createdBy) {
    return true;
  }

  // Psicólogo puede ver casos completos de su escuela
  if (profile.role === 'PSICOLOGO_CAP' && profile.schoolId === caseData.schoolId) {
    return true;
  }

  return false;
}

/**
 * Anonimiza los datos de un caso según el rol del usuario
 */
export function anonymizeCaseData(
  caseData: Case & {
    school?: { id: string } | null;
    creator?: { id: string; name: string; email?: string; role: string } | null;
  },
  profile: ProfileForAnonymization | null
): AnonymizedCase {
  const canViewFull = canViewFullCaseData(profile, {
    schoolId: caseData.schoolId,
    createdBy: caseData.createdBy,
    alternateRoleActivated: caseData.alternateRoleActivated,
    alternateRoleUserId: caseData.alternateRoleUserId,
  });

  // Si puede ver datos completos, retornar todo
  if (canViewFull) {
    return caseData as AnonymizedCase;
  }

  // Si no puede ver datos completos, anonimizar
  const anonymized: AnonymizedCase = {
    ...caseData,
    victimName: null, // Ocultar nombre completo de víctima
    aggressorName: null, // Ocultar nombre completo de agresor
  };

  // Si hay rol alterno activado, ocultar también el creador para proteger identidad
  if (caseData.alternateRoleActivated && caseData.creator) {
    anonymized.creator = {
      id: 'hidden',
      name: 'Información Restringida',
      role: 'RESTRICTED',
    };
  }

  return anonymized;
}

/**
 * Anonimiza un array de casos
 */
export function anonymizeCases(
  cases: (Case & {
    school?: { id: string } | null;
    creator?: { id: string; name?: string; email?: string; role?: string } | null;
  })[],
  profile: ProfileForAnonymization | null
): AnonymizedCase[] {
  return cases.map((caseData) => {
    // If creator doesn't have required fields, add them
    const caseWithFullCreator = {
      ...caseData,
      creator: caseData.creator
        ? {
            id: caseData.creator.id,
            name: caseData.creator.name || 'Unknown',
            email: caseData.creator.email,
            role: caseData.creator.role || 'UNKNOWN',
          }
        : null,
    };
    return anonymizeCaseData(caseWithFullCreator, profile);
  });
}

/**
 * Obtiene el identificador a mostrar para un estudiante (víctima o agresor)
 * Prioridad: RUDE > Código Interno > Nivel/Sección > Nombre completo (solo si tiene permisos)
 */
export function getStudentDisplayIdentifier(
  student: {
    name?: string | null;
    rude?: string | null;
    internalCode?: string | null;
    level?: string | null;
    section?: string | null;
    age?: number | null;
    grade?: string | null;
  },
  canViewFullName: boolean
): string {
  // Si tiene RUDE, mostrarlo
  if (student.rude) {
    return `RUDE: ${student.rude}`;
  }

  // Si tiene código interno
  if (student.internalCode) {
    return `Código: ${student.internalCode}`;
  }

  // Si tiene nivel y sección
  if (student.level && student.section) {
    return `${translateSchoolLevel(student.level)} - ${student.section}`;
  }

  // Si solo tiene nivel
  if (student.level) {
    return `Nivel: ${translateSchoolLevel(student.level)}`;
  }

  // Si solo tiene sección
  if (student.section) {
    return `Sección: ${student.section}`;
  }

  // Si tiene permisos para ver nombre completo
  if (canViewFullName && student.name) {
    return student.name;
  }

  // Si tiene edad o grado como último recurso
  if (student.age) {
    return `Estudiante (${student.age} años)`;
  }

  if (student.grade) {
    return `Estudiante (${translateGrade(student.grade)})`;
  }

  // Fallback
  return 'Estudiante (Sin identificación)';
}










