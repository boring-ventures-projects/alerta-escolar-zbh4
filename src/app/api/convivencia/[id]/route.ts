import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { ConvivenciaPlanStatus, Prisma } from "@prisma/client";

// Schema for updating a plan
const updatePlanSchema = z.object({
  title: z.string().optional(),
  status: z.nativeEnum(ConvivenciaPlanStatus).optional(),

  // Stage 1
  commissionMembers: z.array(z.any()).optional(),
  stage1Completed: z.boolean().optional(),

  // Stage 2
  diagnosisCompletedAt: z.string().optional().nullable(),
  diagnosisDocument: z.string().optional().nullable(),
  identifiedProblems: z.array(z.any()).optional(),
  strengthsIdentified: z.array(z.any()).optional(),
  stage2Completed: z.boolean().optional(),

  // Stage 3
  planObjectives: z.array(z.any()).optional(),
  preventiveStrategies: z.array(z.any()).optional(),
  interventionProtocols: z.array(z.any()).optional(),
  responsiblePersons: z.array(z.any()).optional(),
  timeline: z.array(z.any()).optional(),
  stage3Completed: z.boolean().optional(),

  // Stage 4
  implementationStartDate: z.string().optional().nullable(),
  monitoringActivities: z.array(z.any()).optional(),
  progressReports: z.array(z.any()).optional(),
  stage4Completed: z.boolean().optional(),

  // Stage 5
  evaluationCompletedAt: z.string().optional().nullable(),
  evaluationDocument: z.string().optional().nullable(),
  achievedGoals: z.array(z.any()).optional(),
  lessonsLearned: z.array(z.any()).optional(),
  improvementActions: z.array(z.any()).optional(),
  stage5Completed: z.boolean().optional(),

  // Approval
  approvedByDirector: z.boolean().optional(),
  approvalDate: z.string().optional().nullable(),

  // DDE
  submittedToDDE: z.boolean().optional(),
  submissionDate: z.string().optional().nullable(),
  ddeApprovalDate: z.string().optional().nullable(),
  ddeComments: z.string().optional().nullable(),
});

// GET: Get a specific plan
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
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    // Get user profile
    const userProfile = await prisma.profile.findUnique({
      where: { authUserId: user.id },
    });

    if (!userProfile) {
      return NextResponse.json(
        { error: "Perfil no encontrado" },
        { status: 404 }
      );
    }

    // Get plan
    const plan = await prisma.convivenciaPlan.findUnique({
      where: { id },
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
        school: {
          select: {
            id: true,
            name: true,
            code: true,
          },
        },
        activities: {
          orderBy: {
            plannedDate: "asc",
          },
        },
      },
    });

    if (!plan) {
      return NextResponse.json(
        { error: "Plan no encontrado" },
        { status: 404 }
      );
    }

    // Check access - user must be from the same school or be admin
    const canAccess =
      userProfile.role === "SUPER_ADMIN" ||
      userProfile.role === "ADMIN" ||
      userProfile.schoolId === plan.schoolId;

    if (!canAccess) {
      return NextResponse.json(
        { error: "No tiene permisos para acceder a este plan" },
        { status: 403 }
      );
    }

    return NextResponse.json({ plan });
  } catch (error) {
    console.error("Error fetching plan:", error);
    return NextResponse.json(
      { error: "Error al obtener plan" },
      { status: 500 }
    );
  }
}

// PATCH: Update a plan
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
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    // Get user profile
    const userProfile = await prisma.profile.findUnique({
      where: { authUserId: user.id },
    });

    if (!userProfile) {
      return NextResponse.json(
        { error: "Perfil no encontrado" },
        { status: 404 }
      );
    }

    // Get plan
    const plan = await prisma.convivenciaPlan.findUnique({
      where: { id },
    });

    if (!plan) {
      return NextResponse.json(
        { error: "Plan no encontrado" },
        { status: 404 }
      );
    }

    // Check permissions
    const canEdit =
      userProfile.role === "SUPER_ADMIN" ||
      userProfile.role === "ADMIN" ||
      (userProfile.schoolId === plan.schoolId &&
        ["DIRECTOR", "PSICOLOGO_CAP"].includes(userProfile.role));

    if (!canEdit) {
      return NextResponse.json(
        { error: "No tiene permisos para editar este plan" },
        { status: 403 }
      );
    }

    // Validate and parse body
    const body = await request.json();
    const validatedData = updatePlanSchema.parse(body);

    // Prepare update data - convert dates
    const updateData: Prisma.ConvivenciaPlanUpdateInput = { ...validatedData };

    if (validatedData.diagnosisCompletedAt) {
      updateData.diagnosisCompletedAt = new Date(
        validatedData.diagnosisCompletedAt
      );
    }

    if (validatedData.implementationStartDate) {
      updateData.implementationStartDate = new Date(
        validatedData.implementationStartDate
      );
    }

    if (validatedData.evaluationCompletedAt) {
      updateData.evaluationCompletedAt = new Date(
        validatedData.evaluationCompletedAt
      );
    }

    if (validatedData.approvalDate) {
      updateData.approvalDate = new Date(validatedData.approvalDate);
    }

    if (validatedData.submissionDate) {
      updateData.submissionDate = new Date(validatedData.submissionDate);
    }

    if (validatedData.ddeApprovalDate) {
      updateData.ddeApprovalDate = new Date(validatedData.ddeApprovalDate);
    }

    // Update plan
    const updatedPlan = await prisma.convivenciaPlan.update({
      where: { id },
      data: updateData,
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
        activities: true,
      },
    });

    return NextResponse.json({ plan: updatedPlan });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Datos inválidos", details: error.issues },
        { status: 400 }
      );
    }

    console.error("Error updating plan:", error);
    return NextResponse.json(
      { error: "Error al actualizar plan" },
      { status: 500 }
    );
  }
}

// DELETE: Delete a plan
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
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    // Get user profile
    const userProfile = await prisma.profile.findUnique({
      where: { authUserId: user.id },
    });

    if (!userProfile) {
      return NextResponse.json(
        { error: "Perfil no encontrado" },
        { status: 404 }
      );
    }

    // Get plan
    const plan = await prisma.convivenciaPlan.findUnique({
      where: { id },
    });

    if (!plan) {
      return NextResponse.json(
        { error: "Plan no encontrado" },
        { status: 404 }
      );
    }

    // Only admins and directors of the same school can delete
    const canDelete =
      userProfile.role === "SUPER_ADMIN" ||
      userProfile.role === "ADMIN" ||
      (userProfile.schoolId === plan.schoolId &&
        userProfile.role === "DIRECTOR");

    if (!canDelete) {
      return NextResponse.json(
        { error: "No tiene permisos para eliminar este plan" },
        { status: 403 }
      );
    }

    // Don't allow deletion of approved or active plans
    if (["APPROVED", "ACTIVE", "COMPLETED"].includes(plan.status)) {
      return NextResponse.json(
        { error: "No se puede eliminar un plan aprobado o activo" },
        { status: 400 }
      );
    }

    // Delete plan (cascade will delete activities)
    await prisma.convivenciaPlan.delete({
      where: { id },
    });

    return NextResponse.json({ message: "Plan eliminado exitosamente" });
  } catch (error) {
    console.error("Error deleting plan:", error);
    return NextResponse.json(
      { error: "Error al eliminar plan" },
      { status: 500 }
    );
  }
}
