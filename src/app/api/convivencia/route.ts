import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import { ConvivenciaPlanStatus, Prisma } from "@prisma/client";

// Schema for creating a new plan
const createPlanSchema = z.object({
  title: z.string().min(1, "El título es requerido"),
  academicYear: z.string().min(4, "El año académico es requerido"),
  commissionMembers: z
    .array(
      z.object({
        name: z.string(),
        role: z.string(),
        profileId: z.string().optional(),
      })
    )
    .optional(),
});

// GET: List all plans for a school
export async function GET(request: NextRequest) {
  try {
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
      include: { school: true },
    });

    if (!userProfile || !userProfile.schoolId) {
      return NextResponse.json(
        { error: "Usuario no tiene escuela asignada" },
        { status: 403 }
      );
    }

    // Get query params
    const searchParams = request.nextUrl.searchParams;
    const academicYear = searchParams.get("academicYear");
    const status = searchParams.get("status");

    // Build where clause
    const where: Prisma.ConvivenciaPlanWhereInput = {
      schoolId: userProfile.schoolId,
    };

    if (academicYear) {
      where.academicYear = academicYear;
    }

    if (status) {
      where.status = status as ConvivenciaPlanStatus;
    }

    // Fetch plans
    const plans = await prisma.convivenciaPlan.findMany({
      where,
      include: {
        creator: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
        activities: {
          select: {
            id: true,
            status: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    // Add activity statistics
    const plansWithStats = plans.map(plan => ({
      ...plan,
      activityStats: {
        total: plan.activities.length,
        pending: plan.activities.filter(a => a.status === "PENDING").length,
        inProgress: plan.activities.filter(a => a.status === "IN_PROGRESS")
          .length,
        completed: plan.activities.filter(a => a.status === "COMPLETED").length,
      },
    }));

    return NextResponse.json({ plans: plansWithStats });
  } catch (error) {
    console.error("Error fetching plans:", error);
    return NextResponse.json(
      { error: "Error al obtener planes" },
      { status: 500 }
    );
  }
}

// POST: Create a new plan
export async function POST(request: NextRequest) {
  try {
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

    if (!userProfile || !userProfile.schoolId) {
      return NextResponse.json(
        { error: "Usuario no tiene escuela asignada" },
        { status: 403 }
      );
    }

    // Check permissions - only directors, psychologists, and CAP can create plans
    const canCreate = [
      "DIRECTOR",
      "PSICOLOGO_CAP",
      "ADMIN",
      "SUPER_ADMIN",
    ].includes(userProfile.role);

    if (!canCreate) {
      return NextResponse.json(
        { error: "No tiene permisos para crear planes de convivencia" },
        { status: 403 }
      );
    }

    // Validate request body
    const body = await request.json();
    const validatedData = createPlanSchema.parse(body);

    // Create plan
    const newPlan = await prisma.convivenciaPlan.create({
      data: {
        title: validatedData.title,
        academicYear: validatedData.academicYear,
        schoolId: userProfile.schoolId,
        createdBy: userProfile.id,
        status: "DRAFT",
        commissionMembers: validatedData.commissionMembers || [],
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

    return NextResponse.json({ plan: newPlan }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Datos inválidos", details: error.issues },
        { status: 400 }
      );
    }

    console.error("Error creating plan:", error);
    return NextResponse.json({ error: "Error al crear plan" }, { status: 500 });
  }
}
