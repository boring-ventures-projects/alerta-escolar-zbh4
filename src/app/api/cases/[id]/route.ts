import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import {
  ViolenceType,
  CaseStatus,
  CasePriority,
  CaseSeverity,
  RiskLevel,
  Gender,
  AggressorType,
  Prisma,
} from "@prisma/client";
import { logUpdate, logDelete, logCaseStatusChange } from "@/lib/audit";
import { anonymizeCaseData } from "@/lib/anonymization";
import { canUserManageCase } from "@/lib/alternate-role";

// Validation schema for case update
const updateCaseSchema = z
  .object({
    incidentDate: z.string().optional(),
    incidentTime: z
      .string()
      .regex(
        /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/,
        "Formato de hora inválido (HH:MM)"
      )
      .optional(),
    violenceType: z.nativeEnum(ViolenceType).optional(),
    violenceTypes: z.array(z.nativeEnum(ViolenceType)).optional(),
    intrafamilyRiskLevel: z.enum(["LOW", "MEDIUM", "HIGH"]).optional().nullable(),
    description: z
      .string()
      .min(10, "La descripción debe tener al menos 10 caracteres")
      .optional(),
    location: z.string().min(1, "La ubicación es requerida").optional(),
    customLocation: z.string().optional().nullable(),

    // Victim information
    victimName: z.string().optional().nullable(),
    victimRude: z.string().optional().nullable(),
    victimInternalCode: z.string().optional().nullable(),
    victimLevel: z.string().optional().nullable(),
    victimSection: z.string().optional().nullable(),
    victimAge: z.number().int().positive().optional().nullable(),
    victimGrade: z.string().optional().nullable(),

    // Aggressor information
    // Aggressor information
    aggressors: z
      .array(
        z.object({
          name: z.string().nullish(),
          rude: z.string().nullish(),
          internalCode: z.string().nullish(),
          level: z.string().nullish(),
          section: z.string().nullish(),
          age: z.number().int().positive().nullish(),
          grade: z.string().nullish(),
          gender: z.nativeEnum(Gender).nullish(),
          description: z.string().nullish(),
          relationshipToVictim: z.string().nullish(),
          type: z.nativeEnum(AggressorType).optional().nullable(),
          isDirectorAggressor: z.boolean().optional().default(false),
        })
      )
      .optional(),

    witnesses: z.string().optional().nullable(),
    evidenceFiles: z
      .array(
        z.object({
          name: z.string(),
          url: z.string(),
          type: z.string(),
          size: z.number(),
          uploadedAt: z.string(),
        })
      )
      .optional(),
    status: z.nativeEnum(CaseStatus).optional(),
    priority: z.nativeEnum(CasePriority).optional(),
    severity: z.nativeEnum(CaseSeverity).optional().nullable(),
    riskLevel: z.nativeEnum(RiskLevel).optional().nullable(),

    // AI Analysis Data - single JSON field for all AI-related data
    aiAnalysisData: z
      .object({
        // Classification results
        suggestedSeverity: z.nativeEnum(CaseSeverity).optional(),
        suggestedPriority: z.nativeEnum(CasePriority).optional(),
        suggestedRiskLevel: z.nativeEnum(RiskLevel).optional(),
        suggestedViolenceTypes: z.array(z.nativeEnum(ViolenceType)).optional(),
        confidence: z.number().min(0).max(1).optional(),
        reasoning: z.string().optional(),
        preventiveActions: z.array(z.string()).optional(),
        legalAdvice: z.array(z.string()).optional(),
        protocolSteps: z.array(z.string()).optional(),
        warnings: z.array(z.string()).optional(),
        recommendedReferrals: z.array(z.string()).optional(),
        recommendedResources: z.array(z.object({
          id: z.string(),
          title: z.string(),
          description: z.string().optional(),
          fileUrl: z.string(),
          relevanceReason: z.string(),
        })).optional(),

        // Protocol route
        protocolRoute: z.enum(['RUTA_1', 'RUTA_2', 'RUTA_3']).optional(),
        routeSteps: z.array(z.object({
          step: z.number(),
          name: z.string(),
          description: z.string(),
          status: z.enum(['pending', 'in_progress', 'completed', 'skipped']),
          completedAt: z.string().optional(),
          notes: z.string().optional(),
        })).optional(),
        currentStep: z.number().optional(),
        routeStartedAt: z.string().optional(),
        routeCompletedAt: z.string().optional(),

        // Override tracking
        severityOverridden: z.boolean().optional(),
        overrideReason: z.string().optional(),

        // Acceptance status - indicates if user accepted, rejected, or partially accepted the analysis
        acceptanceStatus: z.enum(['accepted', 'rejected', 'partially_accepted']).optional(),
        acceptedAt: z.string().optional(),
        rejectedAt: z.string().optional(),

        // Metadata
        analyzedAt: z.string().optional(),
        modelVersion: z.string().optional(),
      })
      .optional()
      .nullable(),
  })
  .refine(
    data => {
      // If updating identifiers, at least one must be provided for victim
      if (
        data.victimName !== undefined ||
        data.victimRude !== undefined ||
        data.victimInternalCode !== undefined ||
        data.victimLevel !== undefined ||
        data.victimSection !== undefined
      ) {
        const hasVictimIdentifier = !!(
          (data.victimName &&
            typeof data.victimName === "string" &&
            data.victimName.trim()) ||
          (data.victimRude &&
            typeof data.victimRude === "string" &&
            data.victimRude.trim()) ||
          (data.victimInternalCode &&
            typeof data.victimInternalCode === "string" &&
            data.victimInternalCode.trim()) ||
          (data.victimLevel &&
            typeof data.victimLevel === "string" &&
            data.victimLevel.trim()) ||
          (data.victimSection &&
            typeof data.victimSection === "string" &&
            data.victimSection.trim())
        );
        if (!hasVictimIdentifier) return false;
      }

      // If updating identifiers, at least one must be provided for aggressor
      // If updating identifiers, at least one must be provided for aggressor if aggressors are being updated
      if (data.aggressors && data.aggressors.length > 0) {
        const hasAggressorIdentifier = data.aggressors.some(
          aggressor =>
            !!(
              (aggressor.name &&
                typeof aggressor.name === "string" &&
                aggressor.name.trim()) ||
              (aggressor.rude &&
                typeof aggressor.rude === "string" &&
                aggressor.rude.trim()) ||
              (aggressor.internalCode &&
                typeof aggressor.internalCode === "string" &&
                aggressor.internalCode.trim()) ||
              (aggressor.level &&
                typeof aggressor.level === "string" &&
                aggressor.level.trim()) ||
              (aggressor.section &&
                typeof aggressor.section === "string" &&
                aggressor.section.trim())
            )
        );
        if (!hasAggressorIdentifier) return false;
      }

      return true;
    },
    {
      message:
        "Debe proporcionar al menos una forma de identificación (RUDE, código interno, nivel/sección, o nombre completo)",
    }
  );

/**
 * GET /api/cases/[id] - Obtiene un caso específico
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    // Get current user profile
    const profile = await prisma.profile.findUnique({
      where: { authUserId: user.id },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Perfil no encontrado" },
        { status: 404 }
      );
    }

    // Get case
    const caseData = await prisma.case.findUnique({
      where: { id },
      include: {
        school: {
          select: {
            id: true,
            name: true,
            code: true,
            type: true,
          },
        },
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });

    if (!caseData) {
      return NextResponse.json(
        { error: "Caso no encontrado" },
        { status: 404 }
      );
    }

    if (caseData.isDeleted) {
      return NextResponse.json(
        { error: "Caso no encontrado" },
        { status: 404 }
      );
    }

    // Check permissions (including alternate role logic)
    const accessCheck = await canUserManageCase({
      userId: profile.id,
      caseId: id,
    });

    // Super admins and DDE supervisors can always view
    const canAlwaysView =
      profile.role === "SUPER_ADMIN" ||
      profile.role === "DDE_SUPERVISOR" ||
      profile.role === "DDE_ANALYST" ||
      profile.role === "ADMIN";

    if (!canAlwaysView) {
      // For school-based roles, check if they can manage this case
      if (
        profile.role === "DIRECTOR" ||
        profile.role === "PROFESOR" ||
        profile.role === "PSICOLOGO_CAP"
      ) {
        if (caseData.schoolId !== profile.schoolId) {
          return NextResponse.json(
            { error: "No tienes permisos para ver este caso" },
            { status: 403 }
          );
        }

        // Directors cannot see cases where they are marked as aggressor
        if (profile.role === "DIRECTOR" && caseData.isDirectorAggressor) {
          return NextResponse.json(
            { error: "Caso no encontrado" }, // Return "not found" instead of "forbidden" to avoid revealing they're the aggressor
            { status: 404 }
          );
        }

        // Psychologists/CAP can see director-aggressor cases from their school
        if (profile.role === "PSICOLOGO_CAP" && caseData.isDirectorAggressor) {
          // They have special access to these cases - continue processing
        } else {
          // Check alternate role restrictions for non-director-aggressor cases
          if (!accessCheck.canManage && caseData.alternateRoleActivated) {
            return NextResponse.json(
              {
                error:
                  "Este caso está siendo manejado por un rol alterno debido a conflicto de interés",
              },
              { status: 403 }
            );
          }
        }
      } else {
        return NextResponse.json(
          { error: "No tienes permisos para ver casos" },
          { status: 403 }
        );
      }
    }

    // Anonymize case data based on user role
    const anonymizedCase = anonymizeCaseData(caseData, profile);

    return NextResponse.json(anonymizedCase);
  } catch (error) {
    console.error("Error fetching case:", error);
    return NextResponse.json(
      { error: "Error al obtener el caso" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/cases/[id] - Actualiza un caso
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    // Get current user profile
    const profile = await prisma.profile.findUnique({
      where: { authUserId: user.id },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Perfil no encontrado" },
        { status: 404 }
      );
    }

    // Get existing case
    const existingCase = await prisma.case.findUnique({
      where: { id },
    });

    if (!existingCase || existingCase.isDeleted) {
      return NextResponse.json(
        { error: "Caso no encontrado" },
        { status: 404 }
      );
    }

    // Directors cannot edit cases where they are marked as aggressor
    if (profile.role === "DIRECTOR" && existingCase.isDirectorAggressor) {
      return NextResponse.json(
        { error: "Caso no encontrado" }, // Return "not found" to avoid revealing they're the aggressor
        { status: 404 }
      );
    }

    // Psychologists/CAP have special permissions for director-aggressor cases
    let canManage = false;
    if (
      profile.role === "PSICOLOGO_CAP" &&
      existingCase.isDirectorAggressor &&
      existingCase.schoolId === profile.schoolId
    ) {
      canManage = true; // Psychologist can manage director-aggressor cases in their school
    } else {
      // Check permissions (including alternate role logic)
      const accessCheck = await canUserManageCase({
        userId: profile.id,
        caseId: id,
      });
      canManage = accessCheck.canManage;

      if (!canManage) {
        return NextResponse.json(
          { error: accessCheck.reason },
          { status: 403 }
        );
      }
    }

    // Parse and validate request body
    const body = await request.json();
    const validatedData = updateCaseSchema.parse(body);

    // Track changes for audit log
    const changes: Record<string, { from: unknown; to: unknown }> = {};
    Object.keys(validatedData).forEach(key => {
      const typedKey = key as keyof typeof validatedData;
      const newValue = validatedData[typedKey];
      const oldValue = existingCase[key as keyof typeof existingCase];
      if (
        newValue !== undefined &&
        JSON.stringify(newValue) !== JSON.stringify(oldValue)
      ) {
        changes[key] = { from: oldValue, to: newValue };
      }
    });

    // Prepare update data
    const updateData: Prisma.CaseUpdateInput = {};
    if (validatedData.incidentDate) {
      updateData.incidentDate = new Date(validatedData.incidentDate);
    }
    if (validatedData.incidentTime !== undefined)
      updateData.incidentTime = validatedData.incidentTime;
    if (validatedData.violenceType !== undefined)
      updateData.violenceType = validatedData.violenceType;
    if (validatedData.violenceTypes !== undefined)
      updateData.violenceTypes = validatedData.violenceTypes;
    if (validatedData.intrafamilyRiskLevel !== undefined)
      updateData.intrafamilyRiskLevel = validatedData.intrafamilyRiskLevel;
    if (validatedData.description !== undefined)
      updateData.description = validatedData.description;
    if (validatedData.location !== undefined)
      updateData.location = validatedData.location;
    if (validatedData.customLocation !== undefined)
      updateData.customLocation = validatedData.customLocation;

    // Victim information
    if (validatedData.victimName !== undefined)
      updateData.victimName = validatedData.victimName;
    if (validatedData.victimRude !== undefined)
      updateData.victimRude = validatedData.victimRude;
    if (validatedData.victimInternalCode !== undefined)
      updateData.victimInternalCode = validatedData.victimInternalCode;
    if (validatedData.victimLevel !== undefined)
      updateData.victimLevel = validatedData.victimLevel;
    if (validatedData.victimSection !== undefined)
      updateData.victimSection = validatedData.victimSection;
    if (validatedData.victimAge !== undefined)
      updateData.victimAge = validatedData.victimAge;
    if (validatedData.victimGrade !== undefined)
      updateData.victimGrade = validatedData.victimGrade;

    // Aggressor information
    // Aggressor information
    if (validatedData.aggressors !== undefined)
      updateData.aggressors = validatedData.aggressors as Prisma.InputJsonValue;

    if (validatedData.witnesses !== undefined)
      updateData.witnesses = validatedData.witnesses;
    if (validatedData.evidenceFiles !== undefined)
      updateData.evidenceFiles = validatedData.evidenceFiles;
    if (validatedData.status !== undefined)
      updateData.status = validatedData.status;
    if (validatedData.priority !== undefined)
      updateData.priority = validatedData.priority;
    if (validatedData.severity !== undefined)
      updateData.severity = validatedData.severity;
    if (validatedData.riskLevel !== undefined)
      updateData.riskLevel = validatedData.riskLevel;
    if (validatedData.aiAnalysisData !== undefined)
      updateData.aiAnalysisData = validatedData.aiAnalysisData as Prisma.InputJsonValue;

    // Update case
    const updatedCase = await prisma.case.update({
      where: { id },
      data: updateData,
      include: {
        school: {
          select: {
            id: true,
            name: true,
            code: true,
            type: true,
          },
        },
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
          },
        },
      },
    });

    // Create audit log
    if (Object.keys(changes).length > 0) {
      await logUpdate(
        "Case",
        updatedCase.id,
        updatedCase.caseNumber,
        profile.id,
        changes
      );

      // Special log for status changes
      if (
        validatedData.status &&
        validatedData.status !== existingCase.status
      ) {
        await logCaseStatusChange(
          updatedCase.id,
          updatedCase.caseNumber,
          profile.id,
          existingCase.status,
          validatedData.status
        );
      }
    }

    return NextResponse.json(updatedCase);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Datos inválidos", details: error.issues },
        { status: 400 }
      );
    }

    console.error("Error updating case:", error);
    return NextResponse.json(
      { error: "Error al actualizar el caso" },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/cases/[id] - Elimina (soft delete) un caso
 */
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    // Get current user profile
    const profile = await prisma.profile.findUnique({
      where: { authUserId: user.id },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Perfil no encontrado" },
        { status: 404 }
      );
    }

    // Get case
    const caseData = await prisma.case.findUnique({
      where: { id },
    });

    if (!caseData || caseData.isDeleted) {
      return NextResponse.json(
        { error: "Caso no encontrado" },
        { status: 404 }
      );
    }

    // Check permissions - only admins can delete cases
    if (profile.role !== "ADMIN" && profile.role !== "SUPER_ADMIN") {
      return NextResponse.json(
        { error: "No tienes permisos para eliminar casos" },
        { status: 403 }
      );
    }

    // Soft delete
    await prisma.case.update({
      where: { id },
      data: {
        isDeleted: true,
        deletedAt: new Date(),
        deletedBy: profile.id,
      },
    });

    // Create audit log
    await logDelete("Case", caseData.id, caseData.caseNumber, profile.id);

    return NextResponse.json({ message: "Caso eliminado exitosamente" });
  } catch (error) {
    console.error("Error deleting case:", error);
    return NextResponse.json(
      { error: "Error al eliminar el caso" },
      { status: 500 }
    );
  }
}
