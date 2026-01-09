import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { logCreate, logUpdate } from "@/lib/audit";
import { canUserManageCase } from "@/lib/alternate-role";

// Validation schemas
const measureSchema = z.object({
  id: z.string().optional(),
  description: z.string().min(5, "La descripción debe tener al menos 5 caracteres"),
  responsible: z.string().min(2, "El responsable debe tener al menos 2 caracteres"),
  deadline: z.string().min(1, "La fecha límite es requerida"), // ISO date string
  status: z.enum(["PENDING", "IN_PROGRESS", "COMPLETED"]).default("PENDING"),
  notes: z.string().optional().default(""),
});

const createProtectionPlanSchema = z.object({
  academicMeasures: z.array(measureSchema).optional(),
  environmentalMeasures: z.array(measureSchema).optional(),
  psychosocialMeasures: z.array(measureSchema).optional(),
  nextReviewDate: z.string().optional(), // ISO date string
});

const updateProtectionPlanSchema = createProtectionPlanSchema.partial();

/**
 * GET /api/cases/[id]/protection-plan
 * Get the protection plan for a specific case
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const profile = await prisma.profile.findUnique({
      where: { authUserId: user.id },
      select: { id: true, role: true, schoolId: true },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Perfil no encontrado" },
        { status: 404 }
      );
    }

    // Get the case to check permissions
    const caseData = await prisma.case.findUnique({
      where: { id },
      select: {
        id: true,
        caseNumber: true,
        schoolId: true,
      },
    });

    if (!caseData) {
      return NextResponse.json(
        { error: "Caso no encontrado" },
        { status: 404 }
      );
    }

    // Check access permission
    const canAccess =
      profile.role === "SUPER_ADMIN" ||
      profile.role === "ADMIN" ||
      profile.role === "DDE_SUPERVISOR" ||
      profile.role === "DDE_ANALYST" ||
      (profile.schoolId && profile.schoolId === caseData.schoolId);

    if (!canAccess) {
      return NextResponse.json(
        { error: "No tienes acceso a este caso" },
        { status: 403 }
      );
    }

    // Get protection plan
    const protectionPlan = await prisma.protectionPlan.findUnique({
      where: { caseId: id },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
    });

    return NextResponse.json({ protectionPlan });
  } catch (error) {
    console.error("Error fetching protection plan:", error);
    return NextResponse.json(
      { error: "Error al obtener el plan de protección" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/cases/[id]/protection-plan
 * Create a protection plan for a case
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const profile = await prisma.profile.findUnique({
      where: { authUserId: user.id },
      select: { id: true, role: true, schoolId: true },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Perfil no encontrado" },
        { status: 404 }
      );
    }

    // Check if user can manage this case (including alternate role logic)
    const accessCheck = await canUserManageCase({
      userId: profile.id,
      caseId: id,
    });

    if (!accessCheck.canManage) {
      return NextResponse.json(
        { error: accessCheck.reason },
        { status: 403 }
      );
    }

    // Only DIRECTOR, PSICOLOGO_CAP (when alternate), SUPER_ADMIN, ADMIN can create protection plans
    const canCreate =
      profile.role === "SUPER_ADMIN" ||
      profile.role === "ADMIN" ||
      profile.role === "DIRECTOR" ||
      (profile.role === "PSICOLOGO_CAP" && accessCheck.isAlternateRole);

    if (!canCreate) {
      return NextResponse.json(
        { error: "No tienes permisos para crear planes de protección" },
        { status: 403 }
      );
    }

    // Get the case
    const caseData = await prisma.case.findUnique({
      where: { id },
      select: {
        id: true,
        caseNumber: true,
        schoolId: true,
      },
    });

    if (!caseData) {
      return NextResponse.json(
        { error: "Caso no encontrado" },
        { status: 404 }
      );
    }

    // Check if protection plan already exists
    const existingPlan = await prisma.protectionPlan.findUnique({
      where: { caseId: id },
    });

    if (existingPlan) {
      return NextResponse.json(
        { error: "Ya existe un plan de protección para este caso" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const validationResult = createProtectionPlanSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Datos inválidos", details: validationResult.error.issues },
        { status: 400 }
      );
    }

    const {
      academicMeasures,
      environmentalMeasures,
      psychosocialMeasures,
      nextReviewDate,
    } = validationResult.data;

    // Create protection plan
    const protectionPlan = await prisma.protectionPlan.create({
      data: {
        caseId: id,
        schoolId: caseData.schoolId,
        createdBy: profile.id,
        academicMeasures: academicMeasures || [],
        environmentalMeasures: environmentalMeasures || [],
        psychosocialMeasures: psychosocialMeasures || [],
        nextReviewDate: nextReviewDate ? new Date(nextReviewDate) : null,
        status: "ACTIVE",
      },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
    });

    // Update case status to PROTECTION_PLAN_ACTIVE
    await prisma.case.update({
      where: { id },
      data: {
        status: "PROTECTION_PLAN_ACTIVE",
      },
    });

    // Audit log
    await logCreate(
      "ProtectionPlan",
      protectionPlan.id,
      `Plan de protección para caso ${caseData.caseNumber}`,
      profile.id,
      {
        caseNumber: caseData.caseNumber,
        measuresCount: {
          academic: academicMeasures?.length || 0,
          environmental: environmentalMeasures?.length || 0,
          psychosocial: psychosocialMeasures?.length || 0,
        },
      }
    );

    return NextResponse.json({
      message: "Plan de protección creado exitosamente",
      protectionPlan,
    });
  } catch (error) {
    console.error("Error creating protection plan:", error);
    return NextResponse.json(
      { error: "Error al crear el plan de protección" },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/cases/[id]/protection-plan
 * Update a protection plan
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const profile = await prisma.profile.findUnique({
      where: { authUserId: user.id },
      select: { id: true, role: true, schoolId: true },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Perfil no encontrado" },
        { status: 404 }
      );
    }

    // Check if user can manage this case (including alternate role logic)
    const accessCheck = await canUserManageCase({
      userId: profile.id,
      caseId: id,
    });

    if (!accessCheck.canManage) {
      return NextResponse.json(
        { error: accessCheck.reason },
        { status: 403 }
      );
    }

    // Get the case
    const caseData = await prisma.case.findUnique({
      where: { id },
      select: {
        id: true,
        caseNumber: true,
        schoolId: true,
      },
    });

    if (!caseData) {
      return NextResponse.json(
        { error: "Caso no encontrado" },
        { status: 404 }
      );
    }

    // Get existing plan
    const existingPlan = await prisma.protectionPlan.findUnique({
      where: { caseId: id },
    });

    if (!existingPlan) {
      return NextResponse.json(
        { error: "No existe un plan de protección para este caso" },
        { status: 404 }
      );
    }

    const body = await request.json();
    console.log('PATCH protection-plan received body:', JSON.stringify(body, null, 2));

    const validationResult = updateProtectionPlanSchema.safeParse(body);

    if (!validationResult.success) {
      console.error('Validation failed:', validationResult.error.issues);
      return NextResponse.json(
        { error: "Datos inválidos", details: validationResult.error.issues },
        { status: 400 }
      );
    }

    console.log('Validation successful:', validationResult.data);

    const updateData: {
      academicMeasures?: z.infer<typeof measureSchema>[];
      environmentalMeasures?: z.infer<typeof measureSchema>[];
      psychosocialMeasures?: z.infer<typeof measureSchema>[];
      nextReviewDate?: Date | null;
      lastReviewDate: Date;
    } = {
      lastReviewDate: new Date(),
    };

    if (validationResult.data.academicMeasures !== undefined) {
      updateData.academicMeasures = validationResult.data.academicMeasures;
    }
    if (validationResult.data.environmentalMeasures !== undefined) {
      updateData.environmentalMeasures =
        validationResult.data.environmentalMeasures;
    }
    if (validationResult.data.psychosocialMeasures !== undefined) {
      updateData.psychosocialMeasures =
        validationResult.data.psychosocialMeasures;
    }
    if (validationResult.data.nextReviewDate !== undefined) {
      updateData.nextReviewDate = validationResult.data.nextReviewDate
        ? new Date(validationResult.data.nextReviewDate)
        : null;
    }

    // Update protection plan
    const protectionPlan = await prisma.protectionPlan.update({
      where: { caseId: id },
      data: updateData,
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
    });

    // Audit log
    await logUpdate(
      "ProtectionPlan",
      protectionPlan.id,
      `Plan de protección actualizado para caso ${caseData.caseNumber}`,
      profile.id,
      existingPlan,
      updateData
    );

    return NextResponse.json({
      message: "Plan de protección actualizado exitosamente",
      protectionPlan,
    });
  } catch (error) {
    console.error("Error updating protection plan:", error);
    return NextResponse.json(
      { error: "Error al actualizar el plan de protección" },
      { status: 500 }
    );
  }
}
