import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma/client";
import { createClient } from "@/lib/supabase/server";

/**
 * GET /api/cases/[id]/counter-referrals
 * Get all counter-referrals for a specific case
 */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "No autenticado" }, { status: 401 });
    }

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

    // Get the case
    const caseData = await prisma.case.findUnique({
      where: { id },
      select: {
        id: true,
        caseNumber: true,
        schoolId: true,
      },
    });

    if (!caseData) {
      return NextResponse.json(
        { error: "Caso no encontrado" },
        { status: 404 }
      );
    }

    // Check access permission
    const canAccess =
      profile.role === "SUPER_ADMIN" ||
      profile.role === "ADMIN" ||
      profile.role === "DDE_SUPERVISOR" ||
      profile.role === "DDE_ANALYST" ||
      (profile.schoolId && profile.schoolId === caseData.schoolId);

    if (!canAccess) {
      return NextResponse.json(
        { error: "No tienes acceso a este caso" },
        { status: 403 }
      );
    }

    // Get all counter-referrals for this case
    const counterReferrals = await prisma.counterReferral.findMany({
      where: { caseId: id },
      include: {
        referral: {
          select: {
            id: true,
            referralType: true,
            sentAt: true,
          },
        },
        creator: {
          select: {
            id: true,
            name: true,
            role: true,
          },
        },
      },
      orderBy: {
        receivedAt: "desc",
      },
    });

    return NextResponse.json({ counterReferrals });
  } catch (error) {
    console.error("Error fetching counter-referrals:", error);
    return NextResponse.json(
      { error: "Error al obtener las contra-referencias" },
      { status: 500 }
    );
  }
}
