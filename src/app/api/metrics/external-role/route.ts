import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";
import { ReferralType } from "@prisma/client";

/**
 * GET /api/metrics/external-role
 * Get metrics for external role dashboards (DNA, SLIM, SALUD, FELCN)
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

    // Only external roles can access this endpoint
    const externalRoles = ["DNA_EXTERNAL", "SLIM_EXTERNAL", "SALUD_EXTERNAL", "FELCN_EXTERNAL"];
    if (!externalRoles.includes(profile.role)) {
      return NextResponse.json(
        { error: "No tienes permisos para ver estas métricas" },
        { status: 403 }
      );
    }

    // Map role to referral type
    const roleToReferralType: Record<string, ReferralType> = {
      DNA_EXTERNAL: "DNA",
      SLIM_EXTERNAL: "SLIM",
      SALUD_EXTERNAL: "SALUD",
      FELCN_EXTERNAL: "FELCN",
    };

    const referralType = roleToReferralType[profile.role] as ReferralType;

    // Get pending referrals (sent but not responded)
    const pendingReferrals = await prisma.referral.count({
      where: {
        referralType,
        status: "SENT",
      },
    });

    // Get responded referrals
    const respondedReferrals = await prisma.referral.count({
      where: {
        referralType,
        status: "RESPONDED",
      },
    });

    // Get overdue referrals (past deadline)
    const now = new Date();
    const overdueReferrals = await prisma.referral.count({
      where: {
        referralType,
        status: "SENT",
        responseDeadline: {
          lt: now,
        },
      },
    });

    // Get recent referrals (last 5)
    const recentReferrals = await prisma.referral.findMany({
      where: {
        referralType,
      },
      select: {
        id: true,
        sentAt: true,
        responseDeadline: true,
        status: true,
        case: {
          select: {
            caseNumber: true,
            violenceType: true,
            severity: true,
            school: {
              select: {
                name: true,
              },
            },
          },
        },
      },
      orderBy: {
        sentAt: "desc",
      },
      take: 5,
    });

    return NextResponse.json({
      pendingReferrals,
      respondedReferrals,
      overdueReferrals,
      recentReferrals: recentReferrals.map((ref) => ({
        id: ref.id,
        caseNumber: ref.case.caseNumber,
        violenceType: ref.case.violenceType,
        severity: ref.case.severity || "NONE",
        sentAt: ref.sentAt.toISOString(),
        responseDeadline: ref.responseDeadline?.toISOString() || null,
        status: ref.status,
        schoolName: ref.case.school.name,
      })),
    });
  } catch (error) {
    console.error("Error fetching external role metrics:", error);
    return NextResponse.json(
      { error: "Error al obtener las métricas" },
      { status: 500 }
    );
  }
}
