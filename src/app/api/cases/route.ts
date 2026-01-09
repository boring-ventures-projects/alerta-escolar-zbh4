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
  DrugClassification,
  DrugType,
  DrugsSituation,
  DetectionMethod,
  AggressorType,
  Prisma,
} from "@prisma/client";
import { logCreate } from "@/lib/audit";
import { determineAutomaticReferral } from "@/lib/automatic-referrals";
import { anonymizeCases } from "@/lib/anonymization";
import { activateAlternateRole } from "@/lib/alternate-role";
import { translateViolenceType } from "@/lib/translations";

// Base schema for case fields (shared between draft and full case)
const baseCaseFields = {
  incidentDate: z.string().optional(),
  incidentTime: z
    .string()
    .regex(
      /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/,
      "Formato de hora inválido (HH:MM)"
    )
    .optional(),
  violenceType: z.nativeEnum(ViolenceType).optional(),
  violenceTypes: z.array(z.nativeEnum(ViolenceType)).optional().default([]),
  intrafamilyRiskLevel: z.enum(["LOW", "MEDIUM", "HIGH"]).optional().nullable(),
  description: z.string().optional(),
  location: z.string().optional(),
  customLocation: z.string().nullable().optional(),

  // Victim information
  victimName: z.string().nullish(),
  victimRude: z.string().nullish(),
  victimInternalCode: z.string().nullish(),
  victimLevel: z.string().nullish(),
  victimSection: z.string().nullish(),
  victimAge: z.number().int().positive().nullish(),
  victimGrade: z.string().nullish(),
  victimGender: z.nativeEnum(Gender).optional(),

  // Aggressor information - array of objects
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
    .optional()
    .default([]),

  witnesses: z.string().nullish(),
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
  status: z.nativeEnum(CaseStatus).default("OPEN"),
  priority: z.nativeEnum(CasePriority).default("MEDIUM"),
  severity: z.nativeEnum(CaseSeverity).optional(),
  riskLevel: z.nativeEnum(RiskLevel).optional(),
  isDirectorAggressor: z.boolean().optional().default(false),

  // Drugs-specific fields
  drugClassification: z.nativeEnum(DrugClassification).optional().nullable(),
  drugType: z.nativeEnum(DrugType).optional().nullable(),
  drugsSituation: z.nativeEnum(DrugsSituation).optional().nullable(),
  substanceCustodyDetails: z.string().optional().nullable(),
  isLicitDrugDestroyed: z.boolean().optional().default(false),
  licitDrugDestructionDate: z.string().optional().nullable(),
  licitDrugDestructionWitnesses: z
    .array(
      z.object({
        name: z.string(),
        role: z.string(),
      })
    )
    .optional()
    .nullable(),
  requiresMedicalAttention: z.boolean().optional().default(false),
  felcnArrivalTime: z.string().optional().nullable(),
  felcnNoShow: z.boolean().optional().default(false),

  // Detection method
  detectionMethod: z.nativeEnum(DetectionMethod).optional().nullable(),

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
      recommendedResources: z
        .array(
          z.object({
            id: z.string(),
            title: z.string(),
            description: z.string().optional(),
            fileUrl: z.string(),
            relevanceReason: z.string(),
          })
        )
        .optional(),

      // Protocol route
      protocolRoute: z.enum(["RUTA_1", "RUTA_2", "RUTA_3"]).optional(),
      routeSteps: z
        .array(
          z.object({
            step: z.number(),
            name: z.string(),
            description: z.string(),
            status: z.enum(["pending", "in_progress", "completed", "skipped"]),
            completedAt: z.string().optional(),
            notes: z.string().optional(),
          })
        )
        .optional(),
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
    .optional(),
};

// Draft schema - minimal validation, just needs a description to save
const createDraftSchema = z.object({
  ...baseCaseFields,
  status: z.literal("DRAFT").default("DRAFT"),
});

// Validation schema for full case creation (non-draft)
const createCaseSchema = z
  .object({
    incidentDate: z.string(),
    incidentTime: z
      .string()
      .regex(
        /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/,
        "Formato de hora inválido (HH:MM)"
      ),
    violenceType: z.nativeEnum(ViolenceType),
    violenceTypes: z.array(z.nativeEnum(ViolenceType)).optional().default([]),
    intrafamilyRiskLevel: z
      .enum(["LOW", "MEDIUM", "HIGH"])
      .optional()
      .nullable(),
    description: z
      .string()
      .min(10, "La descripción debe tener al menos 10 caracteres"),
    location: z.string().min(1, "La ubicación es requerida"),
    customLocation: z.string().nullable().optional(),

    // Victim information - all optional, but at least one identifier must be provided
    victimName: z.string().nullish(),
    victimRude: z.string().nullish(),
    victimInternalCode: z.string().nullish(),
    victimLevel: z.string().nullish(),
    victimSection: z.string().nullish(),
    victimAge: z.number().int().positive().min(1, "La edad es requerida"),
    victimGrade: z.string().nullish(),
    victimGender: z.nativeEnum(Gender),

    // Aggressor information - array of objects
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
      .optional()
      .default([]),

    witnesses: z.string().nullish(),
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
    status: z.nativeEnum(CaseStatus).default("OPEN"),
    priority: z.nativeEnum(CasePriority).default("MEDIUM"),
    severity: z.nativeEnum(CaseSeverity).optional(),
    riskLevel: z.nativeEnum(RiskLevel).optional(),
    isDirectorAggressor: z.boolean().optional().default(false),

    // Drugs-specific fields
    drugClassification: z.nativeEnum(DrugClassification).optional().nullable(),
    drugType: z.nativeEnum(DrugType).optional().nullable(),
    drugsSituation: z.nativeEnum(DrugsSituation).optional().nullable(),
    substanceCustodyDetails: z.string().optional().nullable(),
    isLicitDrugDestroyed: z.boolean().optional().default(false),
    licitDrugDestructionDate: z.string().optional().nullable(),
    licitDrugDestructionWitnesses: z
      .array(
        z.object({
          name: z.string(),
          role: z.string(),
        })
      )
      .optional()
      .nullable(),
    requiresMedicalAttention: z.boolean().optional().default(false),
    felcnArrivalTime: z.string().optional().nullable(),
    felcnNoShow: z.boolean().optional().default(false),

    // Detection method
    detectionMethod: z.nativeEnum(DetectionMethod).optional().nullable(),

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
        recommendedResources: z
          .array(
            z.object({
              id: z.string(),
              title: z.string(),
              description: z.string().optional(),
              fileUrl: z.string(),
              relevanceReason: z.string(),
            })
          )
          .optional(),

        // Protocol route
        protocolRoute: z.enum(["RUTA_1", "RUTA_2", "RUTA_3"]).optional(),
        routeSteps: z
          .array(
            z.object({
              step: z.number(),
              name: z.string(),
              description: z.string(),
              status: z.enum([
                "pending",
                "in_progress",
                "completed",
                "skipped",
              ]),
              completedAt: z.string().optional(),
              notes: z.string().optional(),
            })
          )
          .optional(),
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
      .optional(),
  })
  .refine(
    data => {
      // At least one victim identifier must be provided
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

      // At least one aggressor identifier must be provided
      // At least one aggressor identifier must be provided if there are aggressors
      const hasAggressorIdentifier =
        data.aggressors.length > 0
          ? data.aggressors.some(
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
            )
          : true; // If no aggressors, we assume it's valid (or should we require at least one?)
      // User requirement says "need to register more than one", implies at least one usually, but maybe optional?
      // Let's assume at least one is required if it was required before.
      // The previous code required `hasAggressorIdentifier` which was derived from single fields.
      // If those fields were optional in Zod but checked here, it means at least one ID was required.

      return hasVictimIdentifier && hasAggressorIdentifier;
    },
    {
      message:
        "Debe proporcionar al menos una forma de identificación para la víctima y el agresor (RUDE, código interno, nivel/sección, o nombre completo)",
    }
  );

/**
 * Helper function to get destination name for referral type
 */
function getDestinationForReferralType(referralType: string): string {
  const destinationMap: Record<string, string> = {
    DNA: "Defensoría de la Niñez y Adolescencia",
    SLIM: "Servicio Legal Integral Municipal",
    DDE: "Dirección Departamental de Educación",
    MP: "Ministerio Público",
    SALUD: "Servicios de Salud",
    FELCN: "Fuerza Especial de Lucha Contra el Narcotráfico",
    POLICIA: "Policía Boliviana",
  };
  return destinationMap[referralType] || referralType;
}

/**
 * GET /api/cases - Lista casos con filtros y paginación
 */
export async function GET(request: NextRequest) {
  try {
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
      include: { school: true },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Perfil no encontrado" },
        { status: 404 }
      );
    }

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "10");
    const search = searchParams.get("search") || "";
    const violenceType = searchParams.get("violenceType");
    const status = searchParams.get("status");
    const priority = searchParams.get("priority");
    const schoolId = searchParams.get("schoolId");

    // Build where clause based on role
    const where: Prisma.CaseWhereInput = {
      isDeleted: false,
    };

    // Role-based filtering
    if (
      profile.role === "DIRECTOR" ||
      profile.role === "PROFESOR" ||
      profile.role === "PSICOLOGO_CAP"
    ) {
      // Directors, professors, and psychologists can only see cases from their school
      if (!profile.schoolId) {
        return NextResponse.json(
          { error: "No tienes un colegio asignado" },
          { status: 403 }
        );
      }
      where.schoolId = profile.schoolId;

      // Additional filtering for directors - hide cases where they are marked as aggressor
      if (profile.role === "DIRECTOR") {
        where.isDirectorAggressor = false;
      }

      // For psychologists/CAP, show cases with alternate role or where director is aggressor
      if (profile.role === "PSICOLOGO_CAP") {
        where.OR = [
          { alternateRoleActivated: false },
          { alternateRoleUserId: profile.id },
          { isDirectorAggressor: true },
        ];
      } else {
        // For other roles, filter out cases with alternate role activated (unless user is the alternate role)
        where.OR = [
          { alternateRoleActivated: false },
          {
            AND: [
              { alternateRoleActivated: true },
              { alternateRoleUserId: profile.id },
            ],
          },
        ];
      }
    } else if (
      profile.role === "ADMIN" ||
      profile.role === "DDE_SUPERVISOR" ||
      profile.role === "DDE_ANALYST"
    ) {
      // Admins and DDE staff can filter by school or see all
      if (schoolId) {
        where.schoolId = schoolId;
      }
    } else if (
      profile.role === "DNA_EXTERNAL" ||
      profile.role === "SLIM_EXTERNAL" ||
      profile.role === "SALUD_EXTERNAL" ||
      profile.role === "FELCN_EXTERNAL"
    ) {
      // External users can only see cases with referrals to their institution
      // This would require a more complex query with joins, for now return empty
      where.id = "none"; // Placeholder - should be implemented with proper referral filtering
    } else if (profile.role !== "SUPER_ADMIN") {
      // Regular users cannot access cases
      return NextResponse.json(
        { error: "No tienes permisos para ver casos" },
        { status: 403 }
      );
    }

    // Apply filters
    if (search) {
      where.OR = [
        { caseNumber: { contains: search, mode: "insensitive" } },
        { victimName: { contains: search, mode: "insensitive" } },
        { victimRude: { contains: search, mode: "insensitive" } },
        { victimInternalCode: { contains: search, mode: "insensitive" } },
        // Search in JSON is complex, for now we skip specific aggressor field search or implement if needed
        // { aggressors: { array_contains: [{ name: search }] } } - Prisma doesn't support this easily for all DBs
        // We will omit aggressor specific search for now to avoid errors

        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    if (violenceType) {
      where.violenceType = violenceType as ViolenceType;
    }

    if (status) {
      where.status = status as CaseStatus;
    }

    if (priority) {
      where.priority = priority as CasePriority;
    }

    // Get total count
    const total = await prisma.case.count({ where });

    // Get cases with pagination
    const cases = await prisma.case.findMany({
      where,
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
      orderBy: {
        createdAt: "desc",
      },
      skip: (page - 1) * limit,
      take: limit,
    });

    // Anonymize cases based on user role
    const anonymizedCases = anonymizeCases(cases, profile);

    return NextResponse.json({
      cases: anonymizedCases,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Error fetching cases:", error);
    return NextResponse.json(
      { error: "Error al obtener los casos" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/cases - Crea un nuevo caso
 */
export async function POST(request: NextRequest) {
  try {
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
      include: { school: true },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Perfil no encontrado" },
        { status: 404 }
      );
    }

    // Check permissions - DIRECTOR, PROFESOR, PSICOLOGO_CAP, ADMIN, and SUPER_ADMIN can create cases
    if (
      ![
        "DIRECTOR",
        "PROFESOR",
        "PSICOLOGO_CAP",
        "ADMIN",
        "SUPER_ADMIN",
      ].includes(profile.role)
    ) {
      return NextResponse.json(
        { error: "No tienes permisos para crear casos" },
        { status: 403 }
      );
    }

    // Directors, professors, and psychologists must have a school assigned
    if (
      (profile.role === "DIRECTOR" ||
        profile.role === "PROFESOR" ||
        profile.role === "PSICOLOGO_CAP") &&
      !profile.schoolId
    ) {
      return NextResponse.json(
        { error: "No tienes un colegio asignado" },
        { status: 403 }
      );
    }

    // Parse and validate request body
    const body = await request.json();

    // Check if this is a draft save (use relaxed validation)
    const isDraft = body.status === "DRAFT";
    const validatedData = isDraft
      ? createDraftSchema.parse(body)
      : createCaseSchema.parse(body);

    // Determine school ID
    let schoolId: string;
    if (
      profile.role === "DIRECTOR" ||
      profile.role === "PROFESOR" ||
      profile.role === "PSICOLOGO_CAP"
    ) {
      schoolId = profile.schoolId!;
    } else {
      // Admin/Super Admin can specify school
      if (!body.schoolId) {
        return NextResponse.json(
          { error: "Debes especificar un colegio" },
          { status: 400 }
        );
      }
      schoolId = body.schoolId;
    }

    // Generate unique case number (format: CASE-YYYY-NNNN for full cases, DRAFT-YYYY-NNNN for drafts)
    const year = new Date().getFullYear();
    const prefix = isDraft ? "DRAFT" : "CASE";
    const lastCase = await prisma.case.findFirst({
      where: {
        caseNumber: {
          startsWith: `${prefix}-${year}-`,
        },
      },
      orderBy: {
        caseNumber: "desc",
      },
    });

    let caseNumber: string;
    if (lastCase) {
      const lastNumber = parseInt(lastCase.caseNumber.split("-")[2]);
      caseNumber = `${prefix}-${year}-${String(lastNumber + 1).padStart(4, "0")}`;
    } else {
      caseNumber = `${prefix}-${year}-0001`;
    }

    // Create case
    const newCase = await prisma.case.create({
      data: {
        caseNumber,
        // For drafts, incidentDate might be undefined
        ...(validatedData.incidentDate && {
          incidentDate: new Date(validatedData.incidentDate),
        }),
        ...(validatedData.incidentTime && {
          incidentTime: validatedData.incidentTime,
        }),
        violenceType: validatedData.violenceType || null,
        violenceTypes:
          validatedData.violenceTypes && validatedData.violenceTypes.length > 0
            ? validatedData.violenceTypes
            : validatedData.violenceType
              ? [validatedData.violenceType]
              : [],
        intrafamilyRiskLevel: validatedData.intrafamilyRiskLevel || null,
        description: validatedData.description || null,
        location: validatedData.location || null,
        customLocation: validatedData.customLocation || null,

        // Victim information
        victimName: validatedData.victimName || null,
        victimRude: validatedData.victimRude || null,
        victimInternalCode: validatedData.victimInternalCode || null,
        victimLevel: validatedData.victimLevel || null,
        victimSection: validatedData.victimSection || null,
        victimAge: validatedData.victimAge || null,
        victimGrade: validatedData.victimGrade || null,
        victimGender: validatedData.victimGender || null,

        // Aggressor information
        aggressors: (validatedData.aggressors || []) as Prisma.InputJsonValue,

        witnesses: validatedData.witnesses || null,
        evidenceFiles: validatedData.evidenceFiles || [],
        status: validatedData.status,
        priority: validatedData.priority || "MEDIUM",
        severity: validatedData.severity || null,
        riskLevel: validatedData.riskLevel || null,
        isDirectorAggressor: validatedData.isDirectorAggressor || false,
        schoolId,
        createdBy: profile.id,

        // AI Analysis Data - single JSON field
        ...(validatedData.aiAnalysisData && {
          aiAnalysisData: validatedData.aiAnalysisData as Prisma.InputJsonValue,
        }),

        // Drugs-specific fields (for drafts these may be empty)
        drugClassification: validatedData.drugClassification || null,
        drugType: validatedData.drugType || null,
        drugsSituation: validatedData.drugsSituation || null,
        substanceCustodyDetails: validatedData.substanceCustodyDetails || null,
        isLicitDrugDestroyed: validatedData.isLicitDrugDestroyed || false,
        licitDrugDestructionDate:
          validatedData.licitDrugDestructionDate || null,
        ...(validatedData.licitDrugDestructionWitnesses && {
          licitDrugDestructionWitnesses:
            validatedData.licitDrugDestructionWitnesses as Prisma.InputJsonValue,
        }),
        requiresMedicalAttention:
          validatedData.requiresMedicalAttention || false,
        felcnArrivalTime: validatedData.felcnArrivalTime || null,
        felcnNoShow: validatedData.felcnNoShow || false,
        detectionMethod: validatedData.detectionMethod || null,
      },
      include: {
        school: true,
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

    // Create audit log for draft save
    if (isDraft) {
      await logCreate("Case", newCase.id, caseNumber, profile.id, {
        status: "DRAFT",
        schoolId: newCase.schoolId,
        note: "Borrador guardado",
      });

      // Return early for drafts - no referrals, alerts, or notifications
      return NextResponse.json(newCase, { status: 201 });
    }

    // Create audit log for full case (including AI analysis if used)
    await logCreate("Case", newCase.id, caseNumber, profile.id, {
      violenceType: newCase.violenceType,
      schoolId: newCase.schoolId,
      priority: newCase.priority,
      ...(validatedData.aiAnalysisData && {
        aiAnalysis: {
          used: true,
          suggestedSeverity: validatedData.aiAnalysisData.suggestedSeverity,
          suggestedPriority: validatedData.aiAnalysisData.suggestedPriority,
          protocolRoute: validatedData.aiAnalysisData.protocolRoute,
          confidence: validatedData.aiAnalysisData.confidence,
          acceptedSeverity: newCase.severity,
          wasAccepted:
            validatedData.aiAnalysisData.suggestedSeverity === newCase.severity,
        },
      }),
    });

    // Handle alternate role activation if director is aggressor (ALWAYS, regardless of severity)
    if (validatedData.isDirectorAggressor) {
      const alternateResult = await activateAlternateRole({
        caseId: newCase.id,
        schoolId: newCase.schoolId,
        reason: "Director identificado como presunto agresor",
        activatedBy: profile.id,
      });

      if (!alternateResult.success) {
        console.error(
          "Failed to activate alternate role:",
          alternateResult.error
        );
      }
    }

    // Handle automatic referrals based on case characteristics
    if (newCase.severity && newCase.violenceType) {
      const referralDecision = determineAutomaticReferral({
        violenceType: newCase.violenceType,
        severity: newCase.severity,
        victimAge: newCase.victimAge ?? undefined,
        aggressorIsDirector: validatedData.isDirectorAggressor || false,
        hasInjuries: false, // TODO: Detect from case metadata
        requiresImmediate:
          newCase.severity === "SEVERE" || newCase.requiresMedicalAttention,
        // New drugs parameters
        drugClassification: newCase.drugClassification,
        drugsSituation: newCase.drugsSituation,
      });

      // Create primary referral if determined
      if (
        referralDecision.primaryReferral?.shouldRefer &&
        referralDecision.primaryReferral.referralType
      ) {
        const primaryReferral = await prisma.referral.create({
          data: {
            caseId: newCase.id,
            referralType: referralDecision.primaryReferral.referralType,
            destination: getDestinationForReferralType(
              referralDecision.primaryReferral.referralType
            ),
            reason: referralDecision.primaryReferral.reason,
            status: "SENT",
            sentAt: new Date(),
            responseDeadline: referralDecision.primaryReferral.deadline,
            autoAlertSent: referralDecision.primaryReferral.autoAlert,
            autoAlertSentAt: referralDecision.primaryReferral.autoAlert
              ? new Date()
              : null,
            createdBy: profile.id,
          },
        });

        // Update case status to REFERRED
        await prisma.case.update({
          where: { id: newCase.id },
          data: {
            status: "REFERRED",
            referredAt: new Date(),
          },
        });

        // Create alert if auto-alert is enabled
        if (referralDecision.primaryReferral.autoAlert) {
          await prisma.alert.create({
            data: {
              alertType: "SYSTEM",
              rule: "AUTO_REFERRAL_CREATED",
              severity:
                referralDecision.primaryReferral.urgency === "IMMEDIATE"
                  ? "CRITICAL"
                  : "HIGH",
              title: `Derivación Automática a ${referralDecision.primaryReferral.referralType}`,
              description: referralDecision.primaryReferral.reason,
              status: "OPEN",
              caseId: newCase.id,
              metadata: {
                referralId: primaryReferral.id,
                referralType: referralDecision.primaryReferral.referralType,
                autoGenerated: true,
              },
            },
          });
        }

        // Log referral creation
        await logCreate(
          "Referral",
          primaryReferral.id,
          `AUTO: ${referralDecision.primaryReferral.referralType}`,
          profile.id,
          {
            caseId: newCase.id,
            automatic: true,
            reason: referralDecision.primaryReferral.reason,
          }
        );
      }

      // Create secondary referrals
      for (const secondaryRef of referralDecision.secondaryReferrals) {
        if (secondaryRef.shouldRefer && secondaryRef.referralType) {
          const secondaryReferral = await prisma.referral.create({
            data: {
              caseId: newCase.id,
              referralType: secondaryRef.referralType,
              destination: getDestinationForReferralType(
                secondaryRef.referralType
              ),
              reason: secondaryRef.reason,
              status: "SENT",
              sentAt: new Date(),
              responseDeadline: secondaryRef.deadline,
              autoAlertSent: secondaryRef.autoAlert,
              autoAlertSentAt: secondaryRef.autoAlert ? new Date() : null,
              createdBy: profile.id,
            },
          });

          // Create alert for secondary referral if needed
          if (secondaryRef.autoAlert) {
            await prisma.alert.create({
              data: {
                alertType: "SYSTEM",
                rule: "AUTO_REFERRAL_SECONDARY",
                severity:
                  secondaryRef.urgency === "IMMEDIATE" ? "CRITICAL" : "MEDIUM",
                title: `Derivación Secundaria a ${secondaryRef.referralType}`,
                description: secondaryRef.reason,
                status: "OPEN",
                caseId: newCase.id,
                metadata: {
                  referralId: secondaryReferral.id,
                  referralType: secondaryRef.referralType,
                  autoGenerated: true,
                  secondary: true,
                },
              },
            });
          }

          // Log secondary referral
          await logCreate(
            "Referral",
            secondaryReferral.id,
            `AUTO-SEC: ${secondaryRef.referralType}`,
            profile.id,
            {
              caseId: newCase.id,
              automatic: true,
              secondary: true,
              reason: secondaryRef.reason,
            }
          );
        }
      }
    }

    // Create alert to notify director about new case
    // Find director of the school to assign the alert
    const director = await prisma.profile.findFirst({
      where: {
        schoolId: newCase.schoolId,
        role: "DIRECTOR",
        isDeleted: false,
      },
    });

    if (director && newCase.violenceType) {
      await prisma.alert.create({
        data: {
          alertType: "SYSTEM",
          rule: "NEW_CASE_CREATED",
          severity: newCase.severity === "SEVERE" ? "HIGH" : "MEDIUM",
          title: `Nuevo caso registrado: ${newCase.caseNumber}`,
          description: `Se ha registrado un nuevo caso de ${translateViolenceType(newCase.violenceType)} que requiere atención.`,
          status: "OPEN",
          caseId: newCase.id,
          assignedTo: director.id,
          metadata: {
            violenceType: newCase.violenceType,
            severity: newCase.severity,
            priority: newCase.priority,
            createdBy: profile.id,
          },
        },
      });
    }

    return NextResponse.json(newCase, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Datos inválidos", details: error.issues },
        { status: 400 }
      );
    }

    console.error("Error creating case:", error);
    return NextResponse.json(
      { error: "Error al crear el caso" },
      { status: 500 }
    );
  }
}
