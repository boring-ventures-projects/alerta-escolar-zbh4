import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/cases/[id]/referrals
 * Get all referrals for a specific case
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

    const { id } = await params;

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

    // Get case
    const caseData = await prisma.case.findUnique({
      where: { id },
      select: {
        id: true,
        schoolId: true,
      },
    });

    if (!caseData) {
      return NextResponse.json(
        { error: "Caso no encontrado" },
        { status: 404 }
      );
    }

    // Check permissions
    const allowedRoles = ["DIRECTOR", "PROFESOR", "PSICOLOGO_CAP", "DDE_ANALYST", "DDE_SUPERVISOR", "ADMIN", "SUPER_ADMIN"];
    if (!allowedRoles.includes(profile.role)) {
      return NextResponse.json(
        { error: "No tienes permisos para ver derivaciones" },
        { status: 403 }
      );
    }

    // School staff can only see cases from their school
    if ((profile.role === "DIRECTOR" || profile.role === "PROFESOR") && profile.schoolId !== caseData.schoolId) {
      return NextResponse.json(
        { error: "No tienes acceso a este caso" },
        { status: 403 }
      );
    }

    // Get referrals for this case
    const referrals = await prisma.referral.findMany({
      where: {
        caseId: id,
      },
      orderBy: {
        sentAt: "desc",
      },
      select: {
        id: true,
        referralType: true,
        sentAt: true,
        responseDeadline: true,
        status: true,
        counterReferrals: {
          select: {
            id: true,
            response: true,
          },
        },
      },
    });

    return NextResponse.json({
      referrals: referrals.map((ref) => ({
        id: ref.id,
        referralType: ref.referralType,
        sentAt: ref.sentAt.toISOString(),
        responseDeadline: ref.responseDeadline?.toISOString() || null,
        status: ref.status,
        responseReceived: ref.counterReferrals.length > 0,
        responseDetails: ref.counterReferrals.length > 0 ? ref.counterReferrals[0].response : null,
      })),
    });
  } catch (error) {
    console.error("Error fetching case referrals:", error);
    return NextResponse.json(
      { error: "Error al obtener las derivaciones" },
      { status: 500 }
    );
  }
}
