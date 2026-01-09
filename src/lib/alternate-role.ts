/**
 * Alternate Role Management
 *
 * Handles the activation and management of alternate roles when the director
 * is identified as the aggressor in a case. This ensures there's no conflict
 * of interest and maintains the integrity of the investigation.
 *
 * Key features:
 * - Automatic activation when director is flagged as aggressor
 * - Assignment to Psicólogo/CAP member
 * - Automatic notification to DDE for supervision
 * - Complete audit trail of all actions
 */

import { prisma } from "@/lib/prisma/client";
import { Role } from "@prisma/client";

export interface AlternateRoleActivationResult {
  success: boolean;
  activationId?: string;
  alternateUserId?: string;
  ddeNotificationSent: boolean;
  error?: string;
}

export interface AlternateRoleCandidate {
  userId: string;
  name: string;
  role: Role;
  priority: number; // Lower is better
}

/**
 * Activate alternate role for a case where director is the aggressor
 */
export async function activateAlternateRole(params: {
  caseId: string;
  schoolId: string;
  reason: string;
  activatedBy: string; // User who triggered this (could be system)
}): Promise<AlternateRoleActivationResult> {
  const { caseId, schoolId, reason, activatedBy } = params;

  try {
    // 1. Find the best alternate role candidate in the school
    const alternateCandidate = await findBestAlternateRoleCandidate(schoolId);

    if (!alternateCandidate) {
      return {
        success: false,
        ddeNotificationSent: false,
        error: "No suitable alternate role candidate found in school (PSICOLOGO_CAP required)",
      };
    }

    // 2. Create alternate role activation record
    const activation = await prisma.alternateRoleActivation.create({
      data: {
        caseId,
        schoolId,
        alternateUserId: alternateCandidate.userId,
        reason,
        activatedAt: new Date(),
        ddeNotified: false,
        auditTrail: JSON.parse(JSON.stringify({
          activatedBy,
          activatedAt: new Date().toISOString(),
          candidateSelected: alternateCandidate,
        })),
      },
    });

    // 3. Update case with alternate role information
    await prisma.case.update({
      where: { id: caseId },
      data: {
        alternateRoleActivated: true,
        alternateRoleUserId: alternateCandidate.userId,
        alternateRoleActivatedAt: new Date(),
        isDirectorAggressor: true,
      },
    });

    // 4. Create alert for DDE notification
    await prisma.alert.create({
      data: {
        alertType: "ALTERNATE_ROLE_ACTIVATED",
        rule: "DIRECTOR_AS_AGGRESSOR",
        severity: "CRITICAL",
        title: "Rol Alterno Activado - Director como Presunto Agresor",
        description: `Se ha activado el rol alterno para el caso debido a que el director fue identificado como presunto agresor. ${alternateCandidate.name} (${alternateCandidate.role}) ha sido asignado para manejar este caso.`,
        status: "OPEN",
        caseId,
        assignedTo: alternateCandidate.userId,
        escalated: true,
        escalatedTo: "DDE",
        metadata: {
          reason,
          alternateUserId: alternateCandidate.userId,
          alternateName: alternateCandidate.name,
          alternateRole: alternateCandidate.role,
          activationId: activation.id,
        },
      },
    });

    // 5. Send notification to DDE (this would integrate with notification system)
    const ddeNotificationSent = await notifyDDEOfAlternateRoleActivation({
      caseId,
      schoolId,
      activationId: activation.id,
      alternateUser: alternateCandidate,
      reason,
    });

    // 6. Update activation record with DDE notification status
    await prisma.alternateRoleActivation.update({
      where: { id: activation.id },
      data: {
        ddeNotified: ddeNotificationSent,
        ddeNotifiedAt: ddeNotificationSent ? new Date() : null,
      },
    });

    return {
      success: true,
      activationId: activation.id,
      alternateUserId: alternateCandidate.userId,
      ddeNotificationSent,
    };
  } catch (error) {
    console.error("Error activating alternate role:", error);
    return {
      success: false,
      ddeNotificationSent: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Find the best alternate role candidate in a school
 * Priority order:
 * 1. PSICOLOGO_CAP (first choice)
 * 2. ADMIN (if no psychologist available)
 * 3. Most senior PROFESOR (last resort)
 */
async function findBestAlternateRoleCandidate(
  schoolId: string
): Promise<AlternateRoleCandidate | null> {
  // Try to find PSICOLOGO_CAP first
  const psychologist = await prisma.profile.findFirst({
    where: {
      schoolId,
      role: "PSICOLOGO_CAP",
      isDeleted: false,
    },
    orderBy: {
      createdAt: "asc", // Most senior
    },
  });

  if (psychologist) {
    return {
      userId: psychologist.id,
      name: psychologist.name,
      role: psychologist.role,
      priority: 1,
    };
  }

  // Fallback to ADMIN
  const admin = await prisma.profile.findFirst({
    where: {
      schoolId,
      role: "ADMIN",
      isDeleted: false,
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  if (admin) {
    return {
      userId: admin.id,
      name: admin.name,
      role: admin.role,
      priority: 2,
    };
  }

  // Last resort: most senior professor
  const profesor = await prisma.profile.findFirst({
    where: {
      schoolId,
      role: "PROFESOR",
      isDeleted: false,
    },
    orderBy: {
      createdAt: "asc",
    },
  });

  if (profesor) {
    return {
      userId: profesor.id,
      name: profesor.name,
      role: profesor.role,
      priority: 3,
    };
  }

  return null;
}

/**
 * Check if director is the aggressor in a case
 */
export async function isDirectorAggressor(params: {
  caseId: string;
  schoolId: string;
  aggressorName?: string;
}): Promise<boolean> {
  const { schoolId, aggressorName } = params;

  if (!aggressorName) {
    return false;
  }

  // Find the director of the school
  const director = await prisma.profile.findFirst({
    where: {
      schoolId,
      role: "DIRECTOR",
      isDeleted: false,
    },
  });

  if (!director) {
    return false;
  }

  // Simple name matching (could be improved with fuzzy matching)
  const directorNameLower = director.name.toLowerCase().trim();
  const aggressorNameLower = aggressorName.toLowerCase().trim();

  return directorNameLower === aggressorNameLower ||
         directorNameLower.includes(aggressorNameLower) ||
         aggressorNameLower.includes(directorNameLower);
}

/**
 * Deactivate alternate role (when case is closed or director is cleared)
 */
export async function deactivateAlternateRole(params: {
  caseId: string;
  reason: string;
  deactivatedBy: string;
}): Promise<{ success: boolean; error?: string }> {
  const { caseId, reason, deactivatedBy } = params;

  try {
    const activation = await prisma.alternateRoleActivation.findUnique({
      where: { caseId },
    });

    if (!activation) {
      return {
        success: false,
        error: "No active alternate role found for this case",
      };
    }

    // Update activation record
    await prisma.alternateRoleActivation.update({
      where: { caseId },
      data: {
        deactivatedAt: new Date(),
        auditTrail: {
          ...(activation.auditTrail as object),
          deactivatedBy,
          deactivatedAt: new Date().toISOString(),
          deactivationReason: reason,
        },
      },
    });

    // Update case
    await prisma.case.update({
      where: { id: caseId },
      data: {
        alternateRoleActivated: false,
      },
    });

    return { success: true };
  } catch (error) {
    console.error("Error deactivating alternate role:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

/**
 * Get all cases with active alternate roles for a school
 */
export async function getActiveCasesWithAlternateRole(schoolId: string) {
  return await prisma.alternateRoleActivation.findMany({
    where: {
      schoolId,
      deactivatedAt: null,
    },
    include: {
      case: {
        select: {
          id: true,
          caseNumber: true,
          violenceType: true,
          severity: true,
          status: true,
          createdAt: true,
        },
      },
      alternateUser: {
        select: {
          id: true,
          name: true,
          role: true,
          email: true,
        },
      },
    },
  });
}

/**
 * Check if user has permission to manage a case (considering alternate role)
 */
export async function canUserManageCase(params: {
  userId: string;
  caseId: string;
}): Promise<{
  canManage: boolean;
  reason: string;
  isAlternateRole: boolean;
}> {
  const { userId, caseId } = params;

  // Get case details
  const caseData = await prisma.case.findUnique({
    where: { id: caseId },
    select: {
      alternateRoleActivated: true,
      alternateRoleUserId: true,
      createdBy: true,
      schoolId: true,
      isDirectorAggressor: true,
    },
  });

  if (!caseData) {
    return {
      canManage: false,
      reason: "Case not found",
      isAlternateRole: false,
    };
  }

  // Get user details
  const user = await prisma.profile.findUnique({
    where: { id: userId },
    select: {
      role: true,
      schoolId: true,
    },
  });

  if (!user) {
    return {
      canManage: false,
      reason: "User not found",
      isAlternateRole: false,
    };
  }

  // SUPER_ADMIN and DDE_SUPERVISOR can always manage
  if (user.role === "SUPER_ADMIN" || user.role === "DDE_SUPERVISOR") {
    return {
      canManage: true,
      reason: "User has supervisor privileges",
      isAlternateRole: false,
    };
  }

  // Special case: Psychologist/CAP can manage director-aggressor cases
  if (user.role === "PSICOLOGO_CAP" && caseData.isDirectorAggressor && user.schoolId === caseData.schoolId) {
    return {
      canManage: true,
      reason: "Psychologist/CAP has special permission for director-aggressor cases",
      isAlternateRole: true,
    };
  }

  // Check if alternate role is active
  if (caseData.alternateRoleActivated) {
    if (caseData.alternateRoleUserId === userId) {
      return {
        canManage: true,
        reason: "User is the assigned alternate role",
        isAlternateRole: true,
      };
    } else {
      return {
        canManage: false,
        reason: "Alternate role is active for this case and user is not the assigned alternate",
        isAlternateRole: false,
      };
    }
  }

  // Normal case - check if user is director or creator of same school
  // BUT directors cannot manage cases where they are the aggressor
  if (user.role === "DIRECTOR" && user.schoolId === caseData.schoolId && !caseData.isDirectorAggressor) {
    return {
      canManage: true,
      reason: "User is director of the school",
      isAlternateRole: false,
    };
  }

  if (caseData.createdBy === userId) {
    return {
      canManage: true,
      reason: "User created this case",
      isAlternateRole: false,
    };
  }

  return {
    canManage: false,
    reason: "User does not have permission to manage this case",
    isAlternateRole: false,
  };
}

/**
 * Notify DDE of alternate role activation
 * This would integrate with the notification system
 */
async function notifyDDEOfAlternateRoleActivation(params: {
  caseId: string;
  schoolId: string;
  activationId: string;
  alternateUser: AlternateRoleCandidate;
  reason: string;
}): Promise<boolean> {
  const { caseId, schoolId, activationId, alternateUser, reason } = params;

  try {
    // Get case details
    const caseData = await prisma.case.findUnique({
      where: { id: caseId },
      select: {
        caseNumber: true,
        violenceType: true,
        severity: true,
      },
    });

    // Get school details
    const school = await prisma.school.findUnique({
      where: { id: schoolId },
      select: {
        name: true,
        code: true,
        district: true,
      },
    });

    // Get DDE supervisors
    const ddeSupervisors = await prisma.profile.findMany({
      where: {
        role: "DDE_SUPERVISOR",
        isDeleted: false,
      },
      select: {
        email: true,
      },
    });

    if (ddeSupervisors.length === 0) {
      console.warn("No DDE supervisors found to notify");
      return false;
    }

    // TODO: Integrate with email notification system
    // For now, just log the notification
    console.log("DDE Notification:", {
      to: ddeSupervisors.map((s) => s.email),
      subject: `[ALERTA CRÍTICA] Rol Alterno Activado - Caso ${caseData?.caseNumber}`,
      body: {
        activationId,
        caseNumber: caseData?.caseNumber,
        school: school?.name,
        district: school?.district,
        violenceType: caseData?.violenceType,
        severity: caseData?.severity,
        alternateUser: {
          name: alternateUser.name,
          role: alternateUser.role,
        },
        reason,
        timestamp: new Date().toISOString(),
      },
    });

    return true;
  } catch (error) {
    console.error("Error notifying DDE:", error);
    return false;
  }
}

/**
 * Get audit trail for alternate role activation
 */
export async function getAlternateRoleAuditTrail(caseId: string) {
  const activation = await prisma.alternateRoleActivation.findUnique({
    where: { caseId },
    include: {
      alternateUser: {
        select: {
          name: true,
          role: true,
          email: true,
        },
      },
      case: {
        select: {
          caseNumber: true,
          status: true,
        },
      },
    },
  });

  return activation;
}
