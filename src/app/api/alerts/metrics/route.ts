import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { Prisma } from "@prisma/client";

/**
 * GET /api/alerts/metrics
 * Get alert metrics for dashboard display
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

    // Build where clause based on role (same logic as alerts list)
    let where: Prisma.AlertWhereInput = {};

    // Apply role-based filtering (same logic as /api/alerts)
    if (profile.role === "DIRECTOR" || profile.role === "PSICOLOGO_CAP") {
      // Can only see alerts from their school
      if (profile.schoolId) {
        where.OR = [
          {
            case: {
              schoolId: profile.schoolId,
              OR: [
                { alternateRoleActivated: false },
                {
                  AND: [
                    { alternateRoleActivated: true },
                    { alternateRoleUserId: profile.id },
                  ],
                },
              ],
            },
          },
          {
            assignedTo: profile.id,
          },
        ];
      } else {
        where.assignedTo = profile.id;
      }
    } else if (profile.role === "PROFESOR") {
      // Can only see alerts assigned to them OR alerts from cases they created
      // But NOT if alternate role is activated (unless they are the alternate)
      where.OR = [
        { assignedTo: profile.id },
        {
          case: {
            createdBy: profile.id,
            OR: [
              { alternateRoleActivated: false },
              {
                AND: [
                  { alternateRoleActivated: true },
                  { alternateRoleUserId: profile.id },
                ],
              },
            ],
          },
        },
      ];
    } else if (
      profile.role === "ADMIN" ||
      profile.role === "DDE_SUPERVISOR" ||
      profile.role === "DDE_ANALYST"
    ) {
      // Admins and DDE staff can see all alerts (no additional filtering)
    } else if (
      profile.role === "DNA_EXTERNAL" ||
      profile.role === "SLIM_EXTERNAL" ||
      profile.role === "SALUD_EXTERNAL" ||
      profile.role === "FELCN_EXTERNAL"
    ) {
      // External users can only see alerts related to referrals to their institution
      // This would require joins with referrals, for now return empty
      where.id = "none"; // Placeholder
    } else if (profile.role !== "SUPER_ADMIN") {
      // Regular users cannot access alerts
      return NextResponse.json(
        { error: "No tienes permisos para ver alertas" },
        { status: 403 }
      );
    }

    // Date calculations
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfYesterday = new Date(startOfToday);
    startOfYesterday.setDate(startOfYesterday.getDate() - 1);
    const startOf7DaysAgo = new Date(startOfToday);
    startOf7DaysAgo.setDate(startOf7DaysAgo.getDate() - 7);
    const startOf30DaysAgo = new Date(startOfToday);
    startOf30DaysAgo.setDate(startOf30DaysAgo.getDate() - 30);

    // Get metrics in parallel
    const [
      totalAlerts,
      todayAlerts,
      yesterdayAlerts,
      weekAlerts,
      monthAlerts,
      pendingAlerts,
      criticalAlerts,
      highAlerts,
      recentAlerts,
    ] = await Promise.all([
      // Total active alerts
      prisma.alert.count({
        where: {
          ...where,
          status: {
            in: ["OPEN", "ACKNOWLEDGED", "IN_PROGRESS"],
          },
        },
      }),
      // Alerts created today
      prisma.alert.count({
        where: {
          ...where,
          triggeredAt: {
            gte: startOfToday,
          },
        },
      }),
      // Alerts created yesterday
      prisma.alert.count({
        where: {
          ...where,
          triggeredAt: {
            gte: startOfYesterday,
            lt: startOfToday,
          },
        },
      }),
      // Alerts created in last 7 days
      prisma.alert.count({
        where: {
          ...where,
          triggeredAt: {
            gte: startOf7DaysAgo,
          },
        },
      }),
      // Alerts created in last 30 days
      prisma.alert.count({
        where: {
          ...where,
          triggeredAt: {
            gte: startOf30DaysAgo,
          },
        },
      }),
      // Pending alerts (not acknowledged or resolved)
      prisma.alert.count({
        where: {
          ...where,
          status: "OPEN",
        },
      }),
      // Critical alerts
      prisma.alert.count({
        where: {
          ...where,
          severity: "CRITICAL",
          status: {
            in: ["OPEN", "ACKNOWLEDGED", "IN_PROGRESS"],
          },
        },
      }),
      // High severity alerts
      prisma.alert.count({
        where: {
          ...where,
          severity: "HIGH",
          status: {
            in: ["OPEN", "ACKNOWLEDGED", "IN_PROGRESS"],
          },
        },
      }),
      // Recent alerts (last 5)
      prisma.alert.findMany({
        where,
        take: 5,
        orderBy: [{ severity: "desc" }, { triggeredAt: "desc" }],
        include: {
          case: {
            select: {
              id: true,
              caseNumber: true,
              violenceType: true,
              severity: true,
              status: true,
              school: {
                select: {
                  id: true,
                  name: true,
                  code: true,
                },
              },
            },
          },
          assignee: {
            select: {
              id: true,
              name: true,
              role: true,
            },
          },
        },
      }),
    ]);

    // Calculate trends
    const todayVsYesterday = yesterdayAlerts > 0 
      ? ((todayAlerts - yesterdayAlerts) / yesterdayAlerts) * 100 
      : todayAlerts > 0 ? 100 : 0;
    
    const todayVsWeek = weekAlerts > 0
      ? ((todayAlerts - (weekAlerts - todayAlerts) / 6) / ((weekAlerts - todayAlerts) / 6)) * 100
      : todayAlerts > 0 ? 100 : 0;

    return NextResponse.json({
      totalAlerts,
      todayAlerts,
      yesterdayAlerts,
      weekAlerts,
      monthAlerts,
      pendingAlerts,
      criticalAlerts,
      highAlerts,
      todayVsYesterday: Math.round(todayVsYesterday * 100) / 100,
      todayVsWeekAverage: Math.round(todayVsWeek * 100) / 100,
      recentAlerts: recentAlerts.map(alert => ({
        id: alert.id,
        title: alert.title,
        severity: alert.severity,
        status: alert.status,
        alertType: alert.alertType,
        triggeredAt: alert.triggeredAt.toISOString(),
        case: alert.case ? {
          id: alert.case.id,
          caseNumber: alert.case.caseNumber,
          violenceType: alert.case.violenceType,
          severity: alert.case.severity,
          status: alert.case.status,
          school: alert.case.school,
        } : null,
        assignee: alert.assignee,
      })),
    });
  } catch (error) {
    console.error("Error fetching alert metrics:", error);
    return NextResponse.json(
      { error: "Error al obtener las métricas de alertas" },
      { status: 500 }
    );
  }
}