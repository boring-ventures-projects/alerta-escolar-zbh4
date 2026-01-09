import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { ActivityStatus, Prisma } from "@prisma/client";

const updateActivitySchema = z.object({
  title: z.string().optional(),
  description: z.string().optional(),
  plannedDate: z.string().optional(),
  completedDate: z.string().optional().nullable(),
  status: z.nativeEnum(ActivityStatus).optional(),
  attendanceCount: z.number().optional().nullable(),
  results: z.string().optional().nullable(),
  observations: z.string().optional().nullable(),
});

// PATCH: Update an activity
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; activityId: string }> }
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { id, activityId } = await params;

    // Get activity and plan
    const activity = await prisma.convivenciaActivity.findUnique({
      where: { id: activityId },
      include: { plan: true },
    });

    if (!activity || activity.planId !== id) {
      return NextResponse.json(
        { error: "Actividad no encontrada" },
        { status: 404 }
      );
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

    // Check permissions
    const canEdit =
      userProfile.role === "SUPER_ADMIN" ||
      userProfile.role === "ADMIN" ||
      (userProfile.schoolId === activity.plan.schoolId &&
        ["DIRECTOR", "PSICOLOGO_CAP"].includes(userProfile.role));

    if (!canEdit) {
      return NextResponse.json({ status: 403 });
    }

    // Validate body
    const body = await request.json();
    const validatedData = updateActivitySchema.parse(body);

    // Prepare update data
    const updateData: Prisma.ConvivenciaActivityUpdateInput = {
      ...validatedData,
    };

    if (validatedData.plannedDate) {
      updateData.plannedDate = new Date(validatedData.plannedDate);
    }

    if (validatedData.completedDate) {
      updateData.completedDate = new Date(validatedData.completedDate);
    }

    // Update activity
    const updatedActivity = await prisma.convivenciaActivity.update({
      where: { id: activityId },
      data: updateData,
    });

    return NextResponse.json({ activity: updatedActivity });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Datos inválidos", details: error.issues },
        { status: 400 }
      );
    }

    console.error("Error updating activity:", error);
    return NextResponse.json(
      { error: "Error al actualizar actividad" },
      { status: 500 }
    );
  }
}

// DELETE: Delete an activity
export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; activityId: string }> }
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autorizado" }, { status: 401 });
    }

    const { id, activityId } = await params;

    // Get activity and plan
    const activity = await prisma.convivenciaActivity.findUnique({
      where: { id: activityId },
      include: { plan: true },
    });

    if (!activity || activity.planId !== id) {
      return NextResponse.json(
        { error: "Actividad no encontrada" },
        { status: 404 }
      );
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

    // Check permissions
    const canDelete =
      userProfile.role === "SUPER_ADMIN" ||
      userProfile.role === "ADMIN" ||
      (userProfile.schoolId === activity.plan.schoolId &&
        userProfile.role === "DIRECTOR");

    if (!canDelete) {
      return NextResponse.json(
        { error: "No tiene permisos para eliminar esta actividad" },
        { status: 403 }
      );
    }

    // Delete activity
    await prisma.convivenciaActivity.delete({
      where: { id: activityId },
    });

    return NextResponse.json({ message: "Actividad eliminada exitosamente" });
  } catch (error) {
    console.error("Error deleting activity:", error);
    return NextResponse.json(
      { error: "Error al eliminar actividad" },
      { status: 500 }
    );
  }
}
