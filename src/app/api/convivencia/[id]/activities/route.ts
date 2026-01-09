import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { ConvivenciaActivityType } from "@prisma/client";

// Schema for creating an activity
const createActivitySchema = z.object({
  title: z.string().min(1, "El título es requerido"),
  description: z.string().min(1, "La descripción es requerida"),
  type: z.nativeEnum(ConvivenciaActivityType),
  stage: z.number().int().min(1).max(5),
  plannedDate: z.string(),
  targetAudience: z.string().optional(),
  responsiblePersonId: z.string().optional().nullable(),
});

// GET: List activities for a plan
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

    // Get plan to verify access
    const plan = await prisma.convivenciaPlan.findUnique({
      where: { id },
    });

    if (!plan) {
      return NextResponse.json(
        { error: "Plan no encontrado" },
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

    // Check access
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

    // Get activities
    const activities = await prisma.convivenciaActivity.findMany({
      where: { planId: id },
      orderBy: { plannedDate: "asc" },
    });

    return NextResponse.json({ activities });
  } catch (error) {
    console.error("Error fetching activities:", error);
    return NextResponse.json(
      { error: "Error al obtener actividades" },
      { status: 500 }
    );
  }
}

// POST: Create a new activity
export async function POST(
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
    const canCreate =
      userProfile.role === "SUPER_ADMIN" ||
      userProfile.role === "ADMIN" ||
      (userProfile.schoolId === plan.schoolId &&
        ["DIRECTOR", "PSICOLOGO_CAP"].includes(userProfile.role));

    if (!canCreate) {
      return NextResponse.json(
        { error: "No tiene permisos para crear actividades" },
        { status: 403 }
      );
    }

    // Validate body
    const body = await request.json();
    const validatedData = createActivitySchema.parse(body);

    // Create activity
    const newActivity = await prisma.convivenciaActivity.create({
      data: {
        ...validatedData,
        planId: id,
        plannedDate: new Date(validatedData.plannedDate),
        status: "PENDING",
      },
    });

    return NextResponse.json({ activity: newActivity }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Datos inválidos", details: error.issues },
        { status: 400 }
      );
    }

    console.error("Error creating activity:", error);
    return NextResponse.json(
      { error: "Error al crear actividad" },
      { status: 500 }
    );
  }
}
