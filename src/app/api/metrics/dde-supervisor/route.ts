import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/metrics/dde-supervisor
 * Get metrics for DDE Supervisor dashboard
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
      select: { id: true, role: true },
    });

    if (!profile) {
      return NextResponse.json(
        { error: "Perfil no encontrado" },
        { status: 404 }
      );
    }

    // Only DDE supervisors can access this endpoint
    if (profile.role !== "DDE_SUPERVISOR") {
      return NextResponse.json(
        { error: "No tienes permisos para ver estas métricas" },
        { status: 403 }
      );
    }

    // Get total cases in system
    const totalCases = await prisma.case.count({
      where: {
        isDeleted: false,
      },
    });

    // Get pending deletion approvals (placeholder - would need deletionRequests table)
    const pendingApprovals = 0;

    // Get critical alerts
    const criticalAlerts = await prisma.alert.count({
      where: {
        severity: "CRITICAL",
        status: {
          in: ["OPEN", "ACKNOWLEDGED", "IN_PROGRESS"],
        },
      },
    });

    // Get overdue referrals (past their deadline)
    const now = new Date();
    const overdueReferrals = await prisma.referral.count({
      where: {
        status: "SENT",
        responseDeadline: {
          lt: now,
        },
      },
    });

    // Get recent cases from all schools (last 5)
    const recentCases = await prisma.case.findMany({
      where: {
        isDeleted: false,
      },
      select: {
        id: true,
        caseNumber: true,
        violenceType: true,
        severity: true,
        status: true,
        createdAt: true,
        school: {
          select: {
            name: true,
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
      take: 5,
    });

    // Get pending deletion requests (placeholder)
    const pendingDeletions: Array<{
      id: string;
      entityType: string;
      entityName: string;
      requestedBy: string;
      requestedAt: string;
    }> = [];

    return NextResponse.json({
      totalCases,
      pendingApprovals,
      criticalAlerts,
      overdueReferrals,
      recentCases: recentCases.map((c) => ({
        id: c.id,
        caseNumber: c.caseNumber,
        violenceType: c.violenceType,
        severity: c.severity || "NONE",
        status: c.status,
        schoolName: c.school.name,
        createdAt: c.createdAt.toISOString(),
      })),
      pendingDeletions,
    });
  } catch (error) {
    console.error("Error fetching DDE supervisor metrics:", error);
    return NextResponse.json(
      { error: "Error al obtener las métricas" },
      { status: 500 }
    );
  }
}
