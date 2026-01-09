import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/analytics/dde
 * Get analytics for DDE Analyst dashboard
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

    // Get user profile
    const profile = await prisma.profile.findUnique({
      where: { authUserId: user.id },
      select: { id: true, role: true },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Perfil no encontrado" },
        { status: 404 }
      );
    }

    // Only DDE analysts and supervisors can access this endpoint
    if (profile.role !== "DDE_ANALYST" && profile.role !== "DDE_SUPERVISOR") {
      return NextResponse.json(
        { error: "No tienes permisos para ver estas analíticas" },
        { status: 403 }
      );
    }

    // Get period from query params
    const searchParams = request.nextUrl.searchParams;
    const period = searchParams.get("period") || "month";

    // Calculate date range based on period
    const now = new Date();
    const startDate = new Date();
    switch (period) {
      case "week":
        startDate.setDate(now.getDate() - 7);
        break;
      case "month":
        startDate.setMonth(now.getMonth() - 1);
        break;
      case "quarter":
        startDate.setMonth(now.getMonth() - 3);
        break;
      case "year":
        startDate.setFullYear(now.getFullYear() - 1);
        break;
    }

    // Get total cases
    const totalCases = await prisma.case.count({
      where: {
        isDeleted: false,
      },
    });

    // Get total schools with cases
    const schoolsWithCases = await prisma.school.findMany({
      where: {
        cases: {
          some: {
            isDeleted: false,
          },
        },
      },
      select: {
        id: true,
      },
    });
    const totalSchools = schoolsWithCases.length;

    // Get cases this period
    const casesThisPeriod = await prisma.case.count({
      where: {
        isDeleted: false,
        createdAt: {
          gte: startDate,
        },
      },
    });

    // Get cases last period (for trend calculation)
    const lastPeriodStart = new Date(startDate);
    lastPeriodStart.setTime(startDate.getTime() - (now.getTime() - startDate.getTime()));
    const casesLastPeriod = await prisma.case.count({
      where: {
        isDeleted: false,
        createdAt: {
          gte: lastPeriodStart,
          lt: startDate,
        },
      },
    });

    // Calculate trend percentage
    const trendPercentage = casesLastPeriod > 0
      ? ((casesThisPeriod - casesLastPeriod) / casesLastPeriod) * 100
      : 0;

    // Get cases by violence type
    const casesByViolenceTypeRaw = await prisma.case.groupBy({
      by: ["violenceType"],
      where: {
        isDeleted: false,
        violenceType: {
          not: null,
        },
      },
      _count: {
        id: true,
      },
    });

    const casesByViolenceType: Record<string, number> = {};
    casesByViolenceTypeRaw.forEach((item) => {
      if (item.violenceType) {
        casesByViolenceType[item.violenceType] = item._count.id;
      }
    });

    // Get cases by severity
    const casesBySeverityRaw = await prisma.case.groupBy({
      by: ["severity"],
      where: {
        isDeleted: false,
        severity: {
          not: null,
        },
      },
      _count: {
        id: true,
      },
    });

    const casesBySeverity: Record<string, number> = {};
    casesBySeverityRaw.forEach((item) => {
      if (item.severity) {
        casesBySeverity[item.severity] = item._count.id;
      }
    });

    // Get schools with most cases (top 5)
    const schoolsWithMostCases = await prisma.school.findMany({
      where: {
        cases: {
          some: {
            isDeleted: false,
          },
        },
      },
      select: {
        id: true,
        name: true,
        _count: {
          select: {
            cases: {
              where: {
                isDeleted: false,
              },
            },
          },
        },
      },
      orderBy: {
        cases: {
          _count: "desc",
        },
      },
      take: 5,
    });

    // Get recent critical alerts
    const recentAlerts = await prisma.alert.findMany({
      where: {
        severity: {
          in: ["CRITICAL", "HIGH"],
        },
        status: {
          in: ["OPEN", "ACKNOWLEDGED", "IN_PROGRESS"],
        },
      },
      select: {
        id: true,
        title: true,
        severity: true,
        triggeredAt: true,
      },
      orderBy: {
        triggeredAt: "desc",
      },
      take: 5,
    });

    return NextResponse.json({
      totalCases,
      totalSchools,
      casesThisMonth: casesThisPeriod,
      casesLastMonth: casesLastPeriod,
      trendPercentage,
      casesByViolenceType,
      casesBySeverity,
      schoolsWithMostCases: schoolsWithMostCases.map((school) => ({
        schoolId: school.id,
        schoolName: school.name,
        caseCount: school._count.cases,
      })),
      recentAlerts: recentAlerts.map((alert) => ({
        id: alert.id,
        title: alert.title,
        severity: alert.severity,
        createdAt: alert.triggeredAt.toISOString(),
      })),
    });
  } catch (error) {
    console.error("Error fetching DDE analytics:", error);
    return NextResponse.json(
      { error: "Error al obtener las analíticas" },
      { status: 500 }
    );
  }
}
