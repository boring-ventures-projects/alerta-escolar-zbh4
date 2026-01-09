import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/metrics/psychologist
 * Get metrics for psychologist/CAP dashboard
 */
export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    // Get user profile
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

    // Only psychologists can access this endpoint
    if (profile.role !== "PSICOLOGO_CAP") {
      return NextResponse.json(
        { error: "No tienes permisos para ver estas métricas" },
        { status: 403 }
      );
    }

    if (!profile.schoolId) {
      return NextResponse.json(
        { error: "No tienes un colegio asignado" },
        { status: 403 }
      );
    }

    // Get total cases in school
    const totalCases = await prisma.case.count({
      where: {
        schoolId: profile.schoolId,
        isDeleted: false,
      },
    });

    // Get cases assigned to this psychologist
    const assignedCases = await prisma.case.count({
      where: {
        schoolId: profile.schoolId,
        isDeleted: false,
        // Cases where psychologist is involved (you might need to add assignedTo field)
        OR: [
          { createdBy: profile.id },
        ],
      },
    });

    // Get pending alerts assigned to psychologist
    const pendingAlerts = await prisma.alert.count({
      where: {
        assignedTo: profile.id,
        status: {
          in: ["OPEN", "ACKNOWLEDGED", "IN_PROGRESS"],
        },
      },
    });

    // Get severe cases in school
    const severeCases = await prisma.case.count({
      where: {
        schoolId: profile.schoolId,
        isDeleted: false,
        severity: "SEVERE",
        status: {
          not: "RESOLVED",
        },
      },
    });

    // Get recent cases (last 5)
    const recentCases = await prisma.case.findMany({
      where: {
        schoolId: profile.schoolId,
        isDeleted: false,
      },
      select: {
        id: true,
        caseNumber: true,
        violenceType: true,
        severity: true,
        status: true,
        createdAt: true,
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 5,
    });

    return NextResponse.json({
      totalCases,
      assignedCases,
      pendingAlerts,
      severeCases,
      referralsThisMonth: 0, // Placeholder - calculate referrals created this month
      recentCases: recentCases.map((c) => ({
        id: c.id,
        caseNumber: c.caseNumber,
        violenceType: c.violenceType,
        severity: c.severity || "NONE",
        status: c.status,
        createdAt: c.createdAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("Error fetching psychologist metrics:", error);
    return NextResponse.json(
      { error: "Error al obtener las métricas" },
      { status: 500 }
    );
  }
}
